import { createEffect, onCleanup, type Accessor } from "solid-js";
import { tabbable } from "tabbable";
import type { OverlayScopeContextValue } from "../overlay/OverlayScopeContext.tsx";

export type FocusTarget = HTMLElement | false | undefined;

export interface CreateFocusScopeOptions {
	/** Whether focus management is active. */
	active: Accessor<boolean>;
	/**
	 * Whether a newly opened scope should move initial focus. This may end before
	 * `active` when the scope remains mounted for an exit transition.
	 * @default active
	 */
	initialFocusActive?: Accessor<boolean>;
	/** The element whose descendants belong to the scope. */
	container: Accessor<HTMLElement | undefined>;
	/** Separately portalled logical descendants that also belong to the scope. */
	branches?: Accessor<readonly HTMLElement[]>;
	/** Whether keyboard and programmatic focus must remain inside the scope. */
	trapped?: Accessor<boolean>;
	/**
	 * Initial focus target. `false` leaves focus where it is; `undefined` focuses
	 * the first tabbable descendant, falling back to the container.
	 */
	initialFocus?: Accessor<FocusTarget>;
	/** Element to focus when the scope deactivates. `false` disables restoration. */
	returnFocus?: Accessor<FocusTarget>;
	/** Whether an explicit return target should override focus moved outside during exit. */
	forceReturnFocus?: Accessor<boolean>;
	/** Optional logical environment that limits trapping to one window or overlay region. */
	scope?: Accessor<OverlayScopeContextValue | undefined>;
}

interface FocusScopeEntry {
	trapped: Accessor<boolean>;
}

const FOCUS_HISTORY_LIMIT = 20;
const focusScopeStacks = new WeakMap<object, FocusScopeEntry[]>();
const focusHistory = new WeakMap<object, WeakRef<HTMLElement>[]>();

function isConnectedHistoryTarget(
	element: HTMLElement | undefined,
	ownerDocument: Document,
): element is HTMLElement {
	return (
		!!element?.isConnected &&
		element.ownerDocument === ownerDocument &&
		element !== ownerDocument.body
	);
}

function isAvailableReturnTarget(
	element: HTMLElement | undefined,
	ownerDocument: Document,
): element is HTMLElement {
	if (!isConnectedHistoryTarget(element, ownerDocument)) return false;
	for (let current: HTMLElement | null = element; current; current = current.parentElement) {
		if (
			current.hidden ||
			current.inert ||
			current.getAttribute("aria-hidden") === "true" ||
			ownerDocument.defaultView?.getComputedStyle(current).display === "none" ||
			ownerDocument.defaultView?.getComputedStyle(current).visibility === "hidden"
		) {
			return false;
		}
	}
	return true;
}

function addFocusHistory(
	key: object,
	element: HTMLElement | undefined,
	ownerDocument: Document,
): void {
	let history = (focusHistory.get(key) ?? []).filter((entry) =>
		isConnectedHistoryTarget(entry.deref(), ownerDocument),
	);
	if (isConnectedHistoryTarget(element, ownerDocument)) history.push(new WeakRef(element));
	if (history.length > FOCUS_HISTORY_LIMIT) history = history.slice(-FOCUS_HISTORY_LIMIT);
	if (history.length > 0) {
		focusHistory.set(key, history);
	} else {
		focusHistory.delete(key);
	}
}

function getFocusHistoryTarget(key: object, ownerDocument: Document): HTMLElement | undefined {
	const history = (focusHistory.get(key) ?? []).filter((entry) =>
		isConnectedHistoryTarget(entry.deref(), ownerDocument),
	);
	if (history.length > 0) {
		focusHistory.set(key, history);
	} else {
		focusHistory.delete(key);
	}
	for (let index = history.length - 1; index >= 0; index -= 1) {
		const element = history[index]?.deref();
		if (isAvailableReturnTarget(element, ownerDocument)) return element;
	}
	return undefined;
}

function registerFocusScope(key: object, entry: FocusScopeEntry): () => void {
	let stack = focusScopeStacks.get(key);
	if (!stack) {
		stack = [];
		focusScopeStacks.set(key, stack);
	}
	stack.push(entry);

	return () => {
		const index = stack.lastIndexOf(entry);
		if (index !== -1) stack.splice(index, 1);
		if (stack.length === 0) focusScopeStacks.delete(key);
	};
}

function isTopTrappedFocusScope(key: object, entry: FocusScopeEntry): boolean {
	const stack = focusScopeStacks.get(key);
	if (!stack) return false;
	for (let index = stack.length - 1; index >= 0; index -= 1) {
		const candidate = stack[index];
		if (candidate?.trapped()) return candidate === entry;
	}
	return false;
}

function isInsideOverlayScope(
	scope: OverlayScopeContextValue,
	target: EventTarget | null,
): boolean {
	return scope.contains(target);
}

function isVisible(element: HTMLElement, container: HTMLElement): boolean {
	for (let current: HTMLElement | null = element; current; current = current.parentElement) {
		if (
			current.hidden ||
			current.inert ||
			current.getAttribute("aria-hidden") === "true" ||
			current.ownerDocument.defaultView?.getComputedStyle(current).display === "none" ||
			current.ownerDocument.defaultView?.getComputedStyle(current).visibility === "hidden"
		) {
			return false;
		}
		if (current === container) break;
	}
	return true;
}

function getTabbableElements(container: HTMLElement): HTMLElement[] {
	return tabbable(container, { displayCheck: "none" }).filter(
		(element): element is HTMLElement =>
			element instanceof HTMLElement && isVisible(element, container),
	);
}

function getScopeContainers(
	container: HTMLElement,
	branches: Accessor<readonly HTMLElement[]> | undefined,
): HTMLElement[] {
	return [container, ...(branches?.() ?? [])].filter(
		(element, index, elements) =>
			element.isConnected &&
			elements.indexOf(element) === index &&
			!elements.some((other, otherIndex) => otherIndex !== index && other.contains(element)),
	);
}

function containsFocusTarget(
	containers: readonly HTMLElement[],
	target: EventTarget | null,
): boolean {
	return containers.some((container) => target === container || container.contains(target as Node));
}

function getScopeTabbableElements(containers: readonly HTMLElement[]): HTMLElement[] {
	return containers.flatMap(getTabbableElements);
}

function focusElement(element: HTMLElement | undefined): void {
	element?.focus({ preventScroll: true });
}

/**
 * Manages initial focus, optional focus trapping, and focus restoration for an overlay.
 */
export function createFocusScope(options: CreateFocusScopeOptions): void {
	createEffect(() => {
		if (!options.active() || !(options.initialFocusActive?.() ?? options.active())) return;
		const container = options.container();
		if (!container) return;

		const ownerDocument = container.ownerDocument;
		const ownerWindow = ownerDocument.defaultView;
		let focusFrame: number | undefined;

		const focusInitialTarget = () => {
			focusFrame = undefined;
			if (
				!options.active() ||
				!(options.initialFocusActive?.() ?? options.active()) ||
				!container.isConnected
			) {
				return;
			}
			if (container.contains(ownerDocument.activeElement)) return;
			const requestedTarget = options.initialFocus?.();
			if (requestedTarget === false) return;
			const target = requestedTarget ?? getTabbableElements(container)[0] ?? container;
			focusElement(target);
		};

		if (ownerWindow) {
			focusFrame = ownerWindow.requestAnimationFrame(focusInitialTarget);
		} else {
			queueMicrotask(focusInitialTarget);
		}

		onCleanup(() => {
			if (focusFrame !== undefined) ownerWindow?.cancelAnimationFrame(focusFrame);
		});
	});

	createEffect(() => {
		if (!options.active()) return;
		const container = options.container();
		if (!container) return;

		const ownerDocument = container.ownerDocument;
		const overlayScope = options.scope?.();
		const stackKey = overlayScope?.key ?? ownerDocument;
		const scopeEntry: FocusScopeEntry = {
			trapped: () => options.trapped?.() ?? false,
		};
		const unregisterScope = registerFocusScope(stackKey, scopeEntry);
		const previouslyFocused =
			ownerDocument.activeElement instanceof HTMLElement ? ownerDocument.activeElement : undefined;
		addFocusHistory(stackKey, previouslyFocused, ownerDocument);
		let lastFocusedInside: HTMLElement | undefined;
		let redirectingFocus = false;

		const handleKeyDown = (event: KeyboardEvent) => {
			if (
				!isTopTrappedFocusScope(stackKey, scopeEntry) ||
				!options.trapped?.() ||
				event.key !== "Tab" ||
				event.defaultPrevented
			) {
				return;
			}
			if (overlayScope && !isInsideOverlayScope(overlayScope, ownerDocument.activeElement)) return;
			const containers = getScopeContainers(container, options.branches);
			const elements = getScopeTabbableElements(containers);
			if (elements.length === 0) {
				event.preventDefault();
				focusElement(container);
				return;
			}

			const first = elements[0];
			const last = elements[elements.length - 1];
			const activeElement = ownerDocument.activeElement;
			if (
				event.shiftKey &&
				(activeElement === first || !containsFocusTarget(containers, activeElement))
			) {
				event.preventDefault();
				focusElement(last);
			} else if (
				!event.shiftKey &&
				(activeElement === last || !containsFocusTarget(containers, activeElement))
			) {
				event.preventDefault();
				focusElement(first);
			}
		};

		const handleFocusIn = (event: FocusEvent) => {
			if (
				!isTopTrappedFocusScope(stackKey, scopeEntry) ||
				!options.trapped?.() ||
				redirectingFocus
			) {
				return;
			}
			const target = event.target;
			if (overlayScope && !isInsideOverlayScope(overlayScope, target)) return;
			const containers = getScopeContainers(container, options.branches);
			if (target instanceof HTMLElement && containsFocusTarget(containers, target)) {
				lastFocusedInside = target;
				return;
			}

			redirectingFocus = true;
			focusElement(lastFocusedInside ?? getScopeTabbableElements(containers)[0] ?? container);
			redirectingFocus = false;
		};

		ownerDocument.addEventListener("keydown", handleKeyDown, true);
		ownerDocument.addEventListener("focusin", handleFocusIn, true);

		onCleanup(() => {
			ownerDocument.removeEventListener("keydown", handleKeyDown, true);
			ownerDocument.removeEventListener("focusin", handleFocusIn, true);
			unregisterScope();

			const activeElement = ownerDocument.activeElement;
			const requestedTarget = options.returnFocus?.();
			if (requestedTarget === false) return;
			const forceReturnFocus = options.forceReturnFocus?.() ?? false;
			const resolveReturnTarget = () => {
				// An explicit target is component policy (for example, a nested Popover's
				// Trigger) and remains authoritative as long as it is still connected.
				if (isConnectedHistoryTarget(requestedTarget, ownerDocument)) return requestedTarget;
				if (isAvailableReturnTarget(previouslyFocused, ownerDocument)) return previouslyFocused;
				return getFocusHistoryTarget(stackKey, ownerDocument);
			};
			// Default return focus must not override a focus move the user already made
			// outside this scope while its exit transition was still present.
			const containers = getScopeContainers(container, options.branches);
			if (
				!forceReturnFocus &&
				activeElement &&
				activeElement !== ownerDocument.body &&
				!containsFocusTarget(containers, activeElement)
			) {
				return;
			}
			queueMicrotask(() => {
				focusElement(resolveReturnTarget());
			});
		});
	});
}
