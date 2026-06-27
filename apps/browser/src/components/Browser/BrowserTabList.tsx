import type { JSX } from "solid-js";
import { useBrowserRootContext } from "./BrowserRootContext";
import classes from "./index.module.scss";
import type { BrowserTab } from "./types";

export interface BrowserTabListProps {
	children: (tabList: BrowserTab[]) => JSX.Element;
}

export function BrowserTabList(props: BrowserTabListProps) {
	const browserRootContext = useBrowserRootContext();
	return <div class={classes.tabList}>{props.children(browserRootContext.tabs())}</div>;
}

export namespace BrowserTabList {
	export type Props = BrowserTabListProps;
}
