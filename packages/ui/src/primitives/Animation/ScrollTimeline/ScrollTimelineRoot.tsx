import { mergeRefs } from "@solid-primitives/refs";
import { splitProps } from "solid-js";
import { useRender } from "../../../hooks/useRender.tsx";
import { createScrollTimelineFallback } from "./createScrollTimelineFallback.ts";
import { type ScrollTimelineAxis, ScrollTimelineRootContext } from "./ScrollTimelineRootContext.ts";

export interface ScrollTimelineRootProps extends useRender.ComponentProps<"div"> {
	axis?: ScrollTimelineAxis;
	/** A content box whose size can change the scroll range without resizing the root. */
	contentElement?: () => HTMLElement;
}

/** The scroll container. Its layout and overflow belong to the caller. */
export function ScrollTimelineRoot(props: ScrollTimelineRootProps) {
	const [local, others] = splitProps(props, [
		"axis",
		"contentElement",
		"render",
		"children",
		"class",
		"ref",
	]);
	let viewport!: HTMLDivElement;
	const axis = () => local.axis ?? "block";
	const context = {
		axis,
		observe: createScrollTimelineFallback(
			() => viewport,
			axis,
			() => local.contentElement?.(),
		),
	};
	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((node: HTMLDivElement) => {
			viewport = node;
		}, local.ref),
		get children() {
			return local.children;
		},
		props: others,
	});

	return (
		<ScrollTimelineRootContext.Provider value={context}>
			{element()}
		</ScrollTimelineRootContext.Provider>
	);
}

export namespace ScrollTimelineRoot {
	export type Props = ScrollTimelineRootProps;
}
