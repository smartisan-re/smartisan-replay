import clsx from "clsx";
import { createEffect, Show } from "solid-js";
import { useBrowserRootContext } from "./BrowserRootContext";
import classes from "./index.module.scss";
import type { BrowserTab as BrowserTabData } from "./types";

export interface BrowserTabProps {
	tab: BrowserTabData;
}

export function BrowserTab(props: BrowserTabProps) {
	const context = useBrowserRootContext();
	const isActive = () => context.activeTabId() === props.tab.tabId;

	return (
		<div
			class={clsx(classes.tab)}
			{...(isActive()
				? {
						[`data-selected`]: true,
					}
				: {})}
		>
			<button class={classes.tabInner} onClick={() => context.setActiveTab(props.tab.tabId)}>
				<div class={classes.tab_icon}></div>
				<div class={classes.tab_title}>{props.tab.title}</div>
			</button>

			<div class={classes.end_buttons_container}>
				<button
					type="button"
					class={classes.tab_close_button}
					onClick={(event) => {
						context.closeTab(props.tab.tabId);
					}}
					aria-label="关闭"
				/>
			</div>
		</div>
	);
}

export namespace BrowserTab {
	export type Props = BrowserTabProps;
}
