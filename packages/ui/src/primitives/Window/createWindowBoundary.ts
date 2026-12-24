import type { WindowBoundaryRect } from "./WindowManagerContext.tsx";

export function observeWindowBoundary(
	element: HTMLElement,
	onRectChange: (rect: WindowBoundaryRect | undefined) => void,
): () => void {
	const update = () => {
		const rect = element.getBoundingClientRect();
		onRectChange({ left: rect.left, top: rect.top, width: rect.width, height: rect.height });
	};
	const ownerWindow = element.ownerDocument.defaultView;
	const resizeObserver =
		typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(update);
	resizeObserver?.observe(element);
	ownerWindow?.addEventListener("resize", update);
	element.ownerDocument.addEventListener("scroll", update, true);
	update();

	return () => {
		resizeObserver?.disconnect();
		ownerWindow?.removeEventListener("resize", update);
		element.ownerDocument.removeEventListener("scroll", update, true);
		onRectChange(undefined);
	};
}
