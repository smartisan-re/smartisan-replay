export type ScrollAxis = "horizontal" | "vertical";

function isHTMLElement(node: unknown): node is HTMLElement {
	if (!(node instanceof Node)) return false;
	const view = node.ownerDocument?.defaultView;
	return view ? node instanceof view.HTMLElement : node instanceof HTMLElement;
}

function getParentNode(node: Node): Node | null {
	if (isHTMLElement(node) && node.assignedSlot) return node.assignedSlot;
	if (node.parentNode) return node.parentNode;
	return node instanceof ShadowRoot ? node.host : null;
}

function isScrollable(element: HTMLElement, axis: ScrollAxis): boolean {
	const style = element.ownerDocument.defaultView?.getComputedStyle(element);
	if (!style) return false;
	if (axis === "vertical") {
		return (
			(style.overflowY === "auto" || style.overflowY === "scroll") &&
			element.scrollHeight > element.clientHeight
		);
	}
	return (
		(style.overflowX === "auto" || style.overflowX === "scroll") &&
		element.scrollWidth > element.clientWidth
	);
}

/** Returns whether the target is inside a scrollable ancestor before reaching the root. */
export function hasScrollableAncestor(
	target: Element,
	root: HTMLElement,
	axes: readonly ScrollAxis[],
): boolean {
	let node: Node | null = isHTMLElement(target) ? target : null;
	while (isHTMLElement(node) && node !== root) {
		for (const axis of axes) {
			if (isScrollable(node, axis)) return true;
		}
		node = getParentNode(node);
	}
	return false;
}

/** Finds the closest overflowing touch scroller, crossing slots and shadow boundaries. */
export function findScrollableTouchTarget(
	target: EventTarget | null,
	root: HTMLElement,
	axis: ScrollAxis,
): HTMLElement | null {
	let node: Node | null = isHTMLElement(target) ? target : null;
	while (isHTMLElement(node) && node !== root) {
		if (isScrollable(node, axis)) return node;
		node = getParentNode(node);
	}
	return isScrollable(root, axis) ? root : null;
}
