interface PaperLayoutElements {
	viewport: HTMLElement;
	toolbar: HTMLElement;
	content: HTMLElement;
	lineProbe: HTMLElement;
}

/** Round the editor's minimum height up to whole paper lines, including the footer. */
export function createPaperLayout({
	viewport,
	toolbar,
	content,
	lineProbe,
}: PaperLayoutElements): () => void {
	const heights = new Map<Element, number>();
	let frame: number | undefined;

	const update = () => {
		frame = undefined;
		const viewportHeight = heights.get(viewport);
		const toolbarHeight = heights.get(toolbar);
		const lineHeight = heights.get(lineProbe);
		if (
			viewportHeight === undefined ||
			toolbarHeight === undefined ||
			lineHeight === undefined ||
			viewportHeight <= 0 ||
			lineHeight <= 0
		)
			return;

		const remaining = viewportHeight - toolbarHeight;
		const minHeight = Math.max(0, Math.ceil(remaining / lineHeight)) * lineHeight;
		content.style.setProperty("--paper-min-height", `${minHeight}px`);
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
	for (const element of [toolbar, lineProbe]) {
		observer.observe(element, { box: "border-box" });
	}

	return () => {
		observer.disconnect();
		if (frame !== undefined) cancelAnimationFrame(frame);
		content.style.removeProperty("--paper-min-height");
	};
}
