interface PaperLayoutElements {
	viewport: HTMLElement;
	toolbar: HTMLElement;
	content: HTMLElement;
	lineProbe: HTMLElement;
}

/** Keep the decorative paper below the document out of the editor state. */
export function createPaperLayout({
	viewport,
	toolbar,
	content,
	lineProbe,
}: PaperLayoutElements): () => void {
	const heights = new Map<Element, number>();
	let frame: number | undefined;
	let previousHeight: number | undefined;

	const update = () => {
		frame = undefined;
		const viewportHeight = heights.get(viewport);
		const toolbarHeight = heights.get(toolbar);
		const contentHeight = heights.get(content);
		const lineHeight = heights.get(lineProbe);
		if (
			viewportHeight === undefined ||
			toolbarHeight === undefined ||
			contentHeight === undefined ||
			lineHeight === undefined ||
			viewportHeight <= 0 ||
			lineHeight <= 0
		)
			return;

		// The footer occupies one paper line, measured from the same CSS dp probe.
		const remaining = viewportHeight - toolbarHeight - contentHeight - lineHeight;
		const fillHeight = Math.max(0, Math.ceil(remaining / lineHeight)) * lineHeight;
		if (fillHeight === previousHeight) return;
		previousHeight = fillHeight;
		content.style.setProperty("--fill-height", `${fillHeight}px`);
	};

	const observer = new ResizeObserver((entries) => {
		for (const entry of entries) {
			// Layout sizes exclude window transforms; the viewport excludes scrollbars.
			heights.set(
				entry.target,
				entry.target === viewport ? entry.contentRect.height : entry.borderBoxSize[0]!.blockSize,
			);
		}
		if (frame === undefined) frame = requestAnimationFrame(update);
	});
	observer.observe(viewport);
	for (const element of [toolbar, content, lineProbe]) {
		observer.observe(element, { box: "border-box" });
	}

	return () => {
		observer.disconnect();
		if (frame !== undefined) cancelAnimationFrame(frame);
		content.style.removeProperty("--fill-height");
	};
}
