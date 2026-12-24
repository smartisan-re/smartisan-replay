import { createEffect, onCleanup, type Accessor } from "solid-js";
import {
	getOverlayPortalDescendants,
	getOverlayPortalNode,
} from "../overlay/OverlayPortalContext.tsx";
import type { OverlayScopeContextValue } from "../overlay/OverlayScopeContext.tsx";

interface ElementSnapshot {
	element: HTMLElement;
	inert: boolean;
	ariaHidden: string | null;
}

interface ModalLayerEntry {
	container: HTMLElement;
}

interface DocumentModalStack {
	layers: ModalLayerEntry[];
	mutatedElements: ElementSnapshot[];
	observer: MutationObserver | undefined;
}

interface ScopedModalStack {
	layers: ModalLayerEntry[];
	mutatedElements: ElementSnapshot[];
	observer: MutationObserver | undefined;
	scope: OverlayScopeContextValue;
}

const modalStacks = new WeakMap<Document, DocumentModalStack>();
const scopedModalStacks = new WeakMap<object, ScopedModalStack>();

function restoreMutatedElements(stack: Pick<DocumentModalStack, "mutatedElements">): void {
	for (const snapshot of stack.mutatedElements) {
		snapshot.element.inert = snapshot.inert;
		if (snapshot.ariaHidden === null) {
			snapshot.element.removeAttribute("aria-hidden");
		} else {
			snapshot.element.setAttribute("aria-hidden", snapshot.ariaHidden);
		}
	}
	stack.mutatedElements = [];
}

function concealElement(
	stack: Pick<DocumentModalStack, "mutatedElements">,
	element: Element,
): void {
	if (!(element instanceof HTMLElement)) return;
	if (stack.mutatedElements.some((snapshot) => snapshot.element === element)) return;
	stack.mutatedElements.push({
		element,
		inert: element.inert,
		ariaHidden: element.getAttribute("aria-hidden"),
	});
	element.inert = true;
	element.setAttribute("aria-hidden", "true");
}

function addVisibleChild(
	visiblePaths: Map<ParentNode, Set<Element>>,
	parent: ParentNode,
	child: Element,
): void {
	let children = visiblePaths.get(parent);
	if (!children) {
		children = new Set();
		visiblePaths.set(parent, children);
	}
	children.add(child);
}

function addVisiblePath(
	ownerDocument: Document,
	visiblePaths: Map<ParentNode, Set<Element>>,
	container: HTMLElement,
): void {
	let visibleBranch: Element = container;
	while (visibleBranch !== ownerDocument.body) {
		const parentElement = visibleBranch.parentElement;
		if (parentElement) {
			addVisibleChild(visiblePaths, parentElement, visibleBranch);
			visibleBranch = parentElement;
			continue;
		}

		const root = visibleBranch.getRootNode();
		if (root instanceof ShadowRoot) {
			addVisibleChild(visiblePaths, root, visibleBranch);
			visibleBranch = root.host;
			continue;
		}
		break;
	}
}

function getVisibleContainers(topLayer: ModalLayerEntry): HTMLElement[] {
	return [
		topLayer.container,
		...getOverlayPortalDescendants(getOverlayPortalNode(topLayer.container)),
	];
}

function addVisiblePathWithin(
	boundary: HTMLElement | ShadowRoot,
	visiblePaths: Map<ParentNode, Set<Element>>,
	container: HTMLElement,
): void {
	if (container !== boundary && !boundary.contains(container)) return;
	let visibleBranch: Element = container;
	while (visibleBranch !== boundary) {
		const parent = visibleBranch.parentNode;
		if (!parent) break;
		addVisibleChild(visiblePaths, parent, visibleBranch);
		if (parent === boundary) break;
		if (!(parent instanceof Element)) break;
		visibleBranch = parent;
	}
}

function updateDocumentModality(ownerDocument: Document, stack: DocumentModalStack): void {
	restoreMutatedElements(stack);
	const topLayer = stack.layers[stack.layers.length - 1];
	if (!topLayer) return;

	const visiblePaths = new Map<ParentNode, Set<Element>>();
	for (const container of getVisibleContainers(topLayer)) {
		addVisiblePath(ownerDocument, visiblePaths, container);
	}

	for (const [parent, visibleChildren] of visiblePaths) {
		for (const child of parent.children) {
			if (!visibleChildren.has(child)) concealElement(stack, child);
		}
	}
}

function createDocumentModalStack(ownerDocument: Document): DocumentModalStack {
	const stack: DocumentModalStack = {
		layers: [],
		mutatedElements: [],
		observer: undefined,
	};

	stack.observer = new MutationObserver(() => updateDocumentModality(ownerDocument, stack));
	stack.observer.observe(ownerDocument.body, { childList: true, subtree: true });
	return stack;
}

function registerModalLayer(ownerDocument: Document, entry: ModalLayerEntry): () => void {
	let stack = modalStacks.get(ownerDocument);
	if (!stack) {
		stack = createDocumentModalStack(ownerDocument);
		modalStacks.set(ownerDocument, stack);
	}
	stack.layers.push(entry);
	updateDocumentModality(ownerDocument, stack);

	return () => {
		const index = stack.layers.lastIndexOf(entry);
		if (index !== -1) stack.layers.splice(index, 1);
		if (stack.layers.length > 0) {
			updateDocumentModality(ownerDocument, stack);
			return;
		}

		stack.observer?.disconnect();
		restoreMutatedElements(stack);
		modalStacks.delete(ownerDocument);
	};
}

function updateScopedModality(stack: ScopedModalStack): void {
	restoreMutatedElements(stack);
	const topLayer = stack.layers[stack.layers.length - 1];
	if (!topLayer) return;

	const visibleContainers = getVisibleContainers(topLayer);
	const interactionRoot = stack.scope.interactionRoot();
	if (interactionRoot) {
		const visibleWithinRoot = visibleContainers.filter(
			(container) => container === interactionRoot || interactionRoot.contains(container),
		);
		if (visibleWithinRoot.length === 0) {
			concealElement(stack, interactionRoot);
		} else {
			const visiblePaths = new Map<ParentNode, Set<Element>>();
			for (const container of visibleWithinRoot) {
				addVisiblePathWithin(interactionRoot, visiblePaths, container);
			}
			for (const [parent, visibleChildren] of visiblePaths) {
				for (const child of parent.children) {
					if (!visibleChildren.has(child)) concealElement(stack, child);
				}
			}
		}
	}

	const portalContainer = stack.scope.portalContainer();
	if (portalContainer && portalContainer !== interactionRoot) {
		const visiblePaths = new Map<ParentNode, Set<Element>>();
		for (const container of visibleContainers) {
			addVisiblePathWithin(portalContainer, visiblePaths, container);
		}
		for (const [parent, visibleChildren] of visiblePaths) {
			for (const child of parent.children) {
				if (!visibleChildren.has(child)) concealElement(stack, child);
			}
		}
	}

	for (const portal of stack.scope.portalContainers()) {
		const visible = visibleContainers.some(
			(container) =>
				container === portal || container.contains(portal) || portal.contains(container),
		);
		if (!visible) concealElement(stack, portal);
	}
}

function createScopedModalStack(scope: OverlayScopeContextValue): ScopedModalStack {
	const stack: ScopedModalStack = {
		layers: [],
		mutatedElements: [],
		observer: undefined,
		scope,
	};
	stack.observer = new MutationObserver(() => updateScopedModality(stack));
	return stack;
}

function syncScopedObserver(stack: ScopedModalStack): void {
	stack.observer?.disconnect();
	const targets = new Set<Node>();
	const interactionRoot = stack.scope.interactionRoot();
	const portalContainer = stack.scope.portalContainer();
	if (interactionRoot) targets.add(interactionRoot);
	if (portalContainer) targets.add(portalContainer);
	for (const portal of stack.scope.portalContainers()) targets.add(portal);
	for (const target of targets) {
		stack.observer?.observe(target, { childList: true, subtree: true });
	}
}

function registerScopedModalLayer(
	scope: OverlayScopeContextValue,
	entry: ModalLayerEntry,
): () => void {
	let stack = scopedModalStacks.get(scope.key);
	if (!stack) {
		stack = createScopedModalStack(scope);
		scopedModalStacks.set(scope.key, stack);
	}
	stack.layers.push(entry);
	syncScopedObserver(stack);
	updateScopedModality(stack);

	return () => {
		const index = stack.layers.lastIndexOf(entry);
		if (index !== -1) stack.layers.splice(index, 1);
		if (stack.layers.length > 0) {
			updateScopedModality(stack);
			return;
		}

		stack.observer?.disconnect();
		restoreMutatedElements(stack);
		scopedModalStacks.delete(scope.key);
	};
}

export interface CreateModalIsolationOptions {
	active: Accessor<boolean>;
	container: Accessor<HTMLElement | undefined>;
	scope?: Accessor<OverlayScopeContextValue | undefined>;
}

/**
 * Makes content outside the top modal inert in the inherited scope.
 */
export function createModalIsolation(options: CreateModalIsolationOptions): void {
	createEffect(() => {
		if (!options.active()) return;
		const container = options.container();
		if (!container) return;

		const scope = options.scope?.();
		scope?.interactionRoot();
		scope?.portalContainer();
		scope?.portalContainers();
		const unregister = scope
			? registerScopedModalLayer(scope, { container })
			: registerModalLayer(container.ownerDocument, { container });
		onCleanup(unregister);
	});
}
