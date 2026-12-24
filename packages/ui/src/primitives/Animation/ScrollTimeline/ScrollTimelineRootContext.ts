import { type Accessor, createContext, useContext } from "solid-js";

export type ScrollTimelineAxis = "block" | "inline";
export type ScrollTimelineType = "view" | "scroll";

interface ScrollTimelineRootContextValue {
	axis: Accessor<ScrollTimelineAxis>;
	observe: (item: HTMLElement, timeline: ScrollTimelineType, subject: HTMLElement) => () => void;
}

export const ScrollTimelineRootContext = createContext<ScrollTimelineRootContextValue>();

export function useScrollTimelineRootContext() {
	return useContext(ScrollTimelineRootContext)!;
}
