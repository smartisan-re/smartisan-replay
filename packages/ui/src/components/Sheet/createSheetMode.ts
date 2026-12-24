import { createSignal, onCleanup, onMount } from "solid-js";

type SheetMode = "drawer" | "dialog";

/** Reads the closest existing width-query container in CSS pixels, not the viewport. */
export function createSheetMode(getAnchor: () => HTMLElement | undefined) {
	const [mode, setMode] = createSignal<SheetMode>("drawer");

	onMount(() => {
		const anchor = getAnchor();
		const ownerWindow = anchor?.ownerDocument.defaultView;
		if (!anchor || !ownerWindow) return;
		let container = anchor.parentElement;
		while (container) {
			const type = ownerWindow.getComputedStyle(container).containerType;
			if (type?.split(/\s+/).some((value) => value === "size" || value === "inline-size")) break;
			container = container.parentElement;
		}
		// Without a size-query container the wide-container condition does not match.
		if (!container || typeof ownerWindow.ResizeObserver !== "function") return;
		const observer = new ownerWindow.ResizeObserver((entries) => {
			for (const entry of entries) {
				if (entry.target === container)
					setMode(entry.contentRect.width < 480 ? "drawer" : "dialog");
			}
		});
		observer.observe(container);
		onCleanup(() => observer.disconnect());
	});

	return mode;
}
