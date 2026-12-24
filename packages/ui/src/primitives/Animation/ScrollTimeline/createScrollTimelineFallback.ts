import { type Accessor, createEffect, on } from "solid-js";
import type { ScrollTimelineAxis, ScrollTimelineType } from "./ScrollTimelineRootContext.ts";

function progress(distance: number, length: number) {
	if (length === 0) return Number(distance >= 0);
	return Math.min(1, Math.max(0, distance / length));
}

// Only auto, resolved px values, and percentages are supported, not mixed calc(10% + 8px) values.
function scrollPadding(value: string, size: number) {
	if (value === "auto") return 0;
	return value.endsWith("%") ? (parseFloat(value) / 100) * size : parseFloat(value);
}

export function createScrollTimelineFallback(
	viewport: Accessor<HTMLElement>,
	axis: Accessor<ScrollTimelineAxis>,
	contentElement: Accessor<HTMLElement | undefined>,
) {
	const items = new Map<HTMLElement, { timeline: ScrollTimelineType; subject: HTMLElement }>();
	let observer: ResizeObserver;
	let content: HTMLElement | undefined;
	let frame: number | undefined;

	function update() {
		frame = undefined;
		const root = viewport();
		const style = getComputedStyle(root);
		const rect = root.getBoundingClientRect();
		const inline = axis() === "inline";
		const horizontal = inline === (style.writingMode === "horizontal-tb");
		const reverse = inline ? style.direction === "rtl" : style.writingMode.endsWith("-rl");
		const start = horizontal ? rect.left + root.clientLeft : rect.top + root.clientTop;
		const size = horizontal ? root.clientWidth : root.clientHeight;
		const range = (horizontal ? root.scrollWidth : root.scrollHeight) - size;
		const position = horizontal ? root.scrollLeft : root.scrollTop;
		const offset = Math.min(range, Math.max(0, reverse ? -position : position));
		const insetStart = scrollPadding(
			horizontal ? style.scrollPaddingLeft : style.scrollPaddingTop,
			size,
		);
		const insetEnd = scrollPadding(
			horizontal ? style.scrollPaddingRight : style.scrollPaddingBottom,
			size,
		);
		const extent = Math.max(0, size - insetStart - insetEnd);

		// Read all reference boxes before updating styles on any item.
		const measurements = Array.from(items, ([item, { timeline, subject }]) => ({
			item,
			timeline,
			box: subject.getBoundingClientRect(),
		}));

		for (const { item, timeline, box } of measurements) {
			const length = horizontal ? box.width : box.height;
			if (timeline === "scroll") {
				item.style.setProperty("--scroll-offset", String(offset));
				item.style.setProperty("--scroll-remaining", String(range - offset));
				item.style.setProperty("--scroll-progress", String(range ? offset / range : 0));
				item.style.setProperty("--scroll-item-size", String(length));
				continue;
			}

			const distance = reverse
				? (horizontal ? box.right : box.bottom) - (start + insetStart)
				: start + size - insetEnd - (horizontal ? box.left : box.top);
			// A larger subject covers the viewport instead of fitting inside it.
			const entryEnd = Math.min(extent, length);
			const exitStart = Math.max(extent, length);
			item.style.setProperty("--view-progress", String(progress(distance, extent + length)));
			item.style.setProperty("--view-entry-progress", String(progress(distance, entryEnd)));
			item.style.setProperty(
				"--view-contain-progress",
				String(progress(distance - entryEnd, exitStart - entryEnd)),
			);
			item.style.setProperty(
				"--view-exit-progress",
				String(progress(distance - exitStart, entryEnd)),
			);
		}
	}

	function scheduleUpdate() {
		if (frame === undefined) frame = requestAnimationFrame(update);
	}

	function unobserveIfUnused(element: HTMLElement) {
		if (element === viewport() || element === content) return;
		for (const { subject } of items.values()) {
			if (subject === element) return;
		}
		observer.unobserve(element);
	}

	createEffect(
		on([axis, contentElement], ([, nextContent]) => {
			const previous = content;
			content = nextContent;
			if (!items.size) return;
			if (previous !== content) {
				if (previous) unobserveIfUnused(previous);
				if (content) observer.observe(content, { box: "border-box" });
			}
			scheduleUpdate();
		}),
	);

	return function observe(item: HTMLElement, timeline: ScrollTimelineType, subject: HTMLElement) {
		const root = viewport();
		if (!items.size) {
			observer = new ResizeObserver(scheduleUpdate);
			observer.observe(root);
			if (content) observer.observe(content, { box: "border-box" });
			root.addEventListener("scroll", scheduleUpdate);
		}
		items.set(item, { timeline, subject });
		observer.observe(subject, { box: "border-box" });
		scheduleUpdate();

		return () => {
			items.delete(item);
			if (items.size) {
				unobserveIfUnused(subject);
				scheduleUpdate();
			} else {
				observer.disconnect();
				root.removeEventListener("scroll", scheduleUpdate);
				if (frame !== undefined) cancelAnimationFrame(frame);
				frame = undefined;
			}
		};
	};
}
