type ElementFromPointRoot = Node & Partial<Pick<Document, "elementFromPoint">>;

/** Performs hit testing in the popup's own document or shadow root. */
export function getElementAtPoint(
	root: ElementFromPointRoot | null | undefined,
	x: number,
	y: number,
): Element | null {
	return typeof root?.elementFromPoint === "function" ? root.elementFromPoint(x, y) : null;
}
