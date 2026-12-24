import { MemoryRouter, type RouteSectionProps, useLocation } from "@solidjs/router";
import { createEffect, type JSX, Show } from "solid-js";
import { getRouteDisplayUrl, parseBrowserRoute } from "../browser-routes";
import { useBrowserRootContext } from "../BrowserRootContext";
import type { BrowserTabContentContext } from "../types";
import { TabContentRootContext } from "./TabContentRootContext";

export interface TabContentRootProps {
	children?: JSX.Element;
}

export function TabContentRoot(props: TabContentRootProps) {
	const browserRootContext = useBrowserRootContext();
	return (
		<Show when={browserRootContext.activeTab()?.tabId} keyed>
			{(activeTabId) => {
				const contentContext = browserRootContext.getTabContentContext(activeTabId);
				if (!contentContext) {
					return null;
				}
				return (
					<TabContentRootForActiveTab contentContext={contentContext}>
						{props.children}
					</TabContentRootForActiveTab>
				);
			}}
		</Show>
	);
}

interface TabContentRootForActiveTabProps {
	contentContext: BrowserTabContentContext;
	children?: JSX.Element;
}

function TabContentRootForActiveTab(props: TabContentRootForActiveTabProps) {
	function MemoryRouterRootLayout(_routeSectionProps: RouteSectionProps) {
		const location = useLocation();

		createEffect(() => {
			props.contentContext.setDisplayUrl(
				getRouteDisplayUrl(
					parseBrowserRoute(
						location.pathname,
						location.query.url as string | undefined,
						location.query.pageId as string | undefined,
					),
				),
			);
		});

		return (
			<TabContentRootContext.Provider value={props.contentContext}>
				{props.children}
			</TabContentRootContext.Provider>
		);
	}

	return (
		<MemoryRouter
			// Browser 路由是标签页内部状态，需要开启 explicitLinks 并配合修改后的 Link 使用。
			explicitLinks
			history={props.contentContext.history}
			root={MemoryRouterRootLayout}
		/>
	);
}

export namespace TabContentRoot {
	export type Props = TabContentRootProps;
}
