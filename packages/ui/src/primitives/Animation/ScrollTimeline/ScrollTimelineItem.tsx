import { mergeRefs } from "@solid-primitives/refs";
import clsx from "clsx";
import { createEffect, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../../hooks/useRender.tsx";
import classes from "./index.module.scss";
import {
	type ScrollTimelineType,
	useScrollTimelineRootContext,
} from "./ScrollTimelineRootContext.ts";

const supportsNative = {
	view: globalThis.CSS?.supports(
		"(animation-timeline: view(inline)) and (animation-range: entry 0% exit 100%)",
	),
	scroll: globalThis.CSS?.supports(
		"(animation-timeline: scroll(inline)) and (animation-range: 0px 100%)",
	),
};

export interface ScrollTimelineItemProps extends useRender.ComponentProps<"div"> {
	timeline: ScrollTimelineType;
	/** An untransformed reference box for fallback measurements. Defaults to the item. */
	measureElement?: () => HTMLElement;
}

/** Bind the caller's animation to the element's view or its container's scroll progress. */
export function ScrollTimelineItem(props: ScrollTimelineItemProps) {
	const context = useScrollTimelineRootContext();
	const [local, others] = splitProps(props, [
		"timeline",
		"measureElement",
		"render",
		"children",
		"class",
		"ref",
	]);
	let item!: HTMLDivElement;

	if (!supportsNative.view || !supportsNative.scroll) {
		createEffect(() => {
			if (!supportsNative[local.timeline]) {
				onCleanup(context.observe(item, local.timeline, local.measureElement?.() ?? item));
			}
		});
	}

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return clsx(classes.item, local.class);
		},
		ref: mergeRefs((node: HTMLDivElement) => {
			item = node;
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get "data-scroll-timeline"() {
				return supportsNative[local.timeline] ? "native" : "fallback";
			},
			get "data-axis"() {
				return context.axis();
			},
			get "data-timeline"() {
				return local.timeline;
			},
		}),
	});

	return <>{element()}</>;
}

export namespace ScrollTimelineItem {
	export type Props = ScrollTimelineItemProps;
}
