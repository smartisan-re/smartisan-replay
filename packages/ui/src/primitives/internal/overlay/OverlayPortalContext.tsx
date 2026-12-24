import { createContext, type Accessor, useContext } from "solid-js";
import { eventOccurredInside } from "./eventOccurredInside.ts";
import type { OverlayScopeContextValue } from "./OverlayScopeContext.tsx";

export interface OverlayPortalNode {
	container: Accessor<HTMLElement | undefined>;
	parent: OverlayPortalNode | undefined;
	children: Set<OverlayPortalNode>;
}

export interface OverlayPortalContextValue {
	node: OverlayPortalNode;
	scope?: OverlayScopeContextValue;
}

export const OverlayPortalContext = createContext<OverlayPortalContextValue>();
const overlayPortalNodes = new WeakMap<HTMLElement, OverlayPortalNode>();

export function registerOverlayPortalNode(
	container: HTMLElement,
	node: OverlayPortalNode,
): () => void {
	overlayPortalNodes.set(container, node);
	return () => {
		if (overlayPortalNodes.get(container) === node) overlayPortalNodes.delete(container);
	};
}

export function getOverlayPortalNode(
	container: HTMLElement | undefined,
): OverlayPortalNode | undefined {
	return container ? overlayPortalNodes.get(container) : undefined;
}

/** Returns the closest logical portal node, including across a DOM Portal boundary. */
export function useOverlayPortalNode(): OverlayPortalNode | undefined {
	return useContext(OverlayPortalContext)?.node;
}

/** Returns the mounted containers of every logical descendant portal. */
export function getOverlayPortalDescendants(node: OverlayPortalNode | undefined): HTMLElement[] {
	if (!node) return [];
	const containers: HTMLElement[] = [];
	const visit = (current: OverlayPortalNode) => {
		for (const child of current.children) {
			const container = child.container();
			if (container?.isConnected) containers.push(container);
			visit(child);
		}
	};
	visit(node);
	return containers;
}

/** Tests an event against every separately portalled logical descendant. */
export function eventOccurredInOverlayPortalDescendants(
	event: Event,
	node: OverlayPortalNode | undefined,
): boolean {
	return getOverlayPortalDescendants(node).some((container) =>
		eventOccurredInside(event, container),
	);
}

/** Returns the overlay scope inherited by the closest logical portal. */
export function useOverlayPortalScope(): OverlayScopeContextValue | undefined {
	return useContext(OverlayPortalContext)?.scope;
}
