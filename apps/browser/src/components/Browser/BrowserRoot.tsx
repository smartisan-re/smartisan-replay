import { createMemoryHistory } from "@solidjs/router";
import { createSignal, onCleanup, type JSX } from "solid-js";
import { createStore, produce } from "solid-js/store";
import { createNewTabContent, getInitialRouterPath, getRouteDisplayUrl } from "./browser-routes";
import { BrowserRootContext } from "./BrowserRootContext";
import type { BrowserTab, BrowserTabContentContext, TabContentType } from "./types";

export interface BrowserRootProps {
	children?: JSX.Element;
}

interface BrowserRootStore {
	tabs: BrowserTab[];
	activeTabId: string | undefined;
}

function generateTabId(): string {
	return crypto.randomUUID();
}

const REFRESH_BLANK_DURATION_MS = 2000;

function createTabContentContext(
	tabId: string,
	content: TabContentType,
	setTabTitle: (tabId: string, title: string) => void,
): BrowserTabContentContext {
	const history = createMemoryHistory();
	history.set({ value: getInitialRouterPath(content), replace: true });

	const [displayUrl, setDisplayUrl] = createSignal(getRouteDisplayUrl(content));
	const [isRefreshing, setIsRefreshing] = createSignal(false);
	let refreshTimeoutHandle: ReturnType<typeof setTimeout> | undefined;

	function clearRefreshTimeout(): void {
		if (refreshTimeoutHandle !== undefined) {
			clearTimeout(refreshTimeoutHandle);
			refreshTimeoutHandle = undefined;
		}
	}

	return {
		history,
		displayUrl,
		setDisplayUrl,
		setTitle: (title) => setTabTitle(tabId, title),
		isRefreshing,
		navigate: (content) => history.set({ value: getInitialRouterPath(content) }),
		goBack: () => history.go(-1),
		goForward: () => history.go(1),
		refresh: () => {
			clearRefreshTimeout();
			setIsRefreshing(true);
			refreshTimeoutHandle = setTimeout(() => {
				refreshTimeoutHandle = undefined;
				setIsRefreshing(false);
			}, REFRESH_BLANK_DURATION_MS);
		},
		dispose: clearRefreshTimeout,
	};
}

function createBrowserTab(
	content: TabContentType,
	setTabTitle: (tabId: string, title: string) => void,
): BrowserTab {
	const tabId = generateTabId();
	return {
		tabId,
		content,
		contentContext: createTabContentContext(tabId, content, setTabTitle),
	};
}

export function BrowserRoot(props: BrowserRootProps) {
	const initialTab = createBrowserTab(createNewTabContent(), setTabTitle);
	const [store, setStore] = createStore<BrowserRootStore>({
		tabs: [initialTab],
		activeTabId: initialTab.tabId,
	});

	function setTabTitle(tabId: string, title: string): void {
		setStore("tabs", (tab) => tab.tabId === tabId, "title", title);
	}

	function createTab(content: TabContentType): string {
		const newTab = createBrowserTab(content, setTabTitle);

		setStore(
			produce((draft) => {
				draft.tabs.push(newTab);
				draft.activeTabId = newTab.tabId;
			}),
		);
		return newTab.tabId;
	}

	function setActiveTab(tabId: string): void {
		setStore("activeTabId", tabId);
	}

	function closeTab(tabId: string): void {
		const closingIndex = store.tabs.findIndex((tab) => tab.tabId === tabId);
		if (closingIndex === -1) {
			return;
		}

		const closingTab = store.tabs[closingIndex];
		if (!closingTab) {
			return;
		}

		const remainingTabs = store.tabs.filter((tab) => tab.tabId !== tabId);
		closingTab.contentContext.dispose();

		if (remainingTabs.length === 0) {
			const newTab = createBrowserTab(createNewTabContent(), setTabTitle);
			setStore("tabs", [newTab]);
			setStore("activeTabId", newTab.tabId);
			return;
		}

		const wasActive = store.activeTabId === tabId;
		const nextActiveTab =
			remainingTabs[closingIndex] ?? remainingTabs[closingIndex - 1] ?? remainingTabs[0];
		setStore("tabs", remainingTabs);
		if (wasActive && nextActiveTab) {
			setStore("activeTabId", nextActiveTab.tabId);
		}
	}

	function getTabContentContext(tabId: string): BrowserTabContentContext | undefined {
		return store.tabs.find((tab) => tab.tabId === tabId)?.contentContext;
	}

	onCleanup(() => {
		for (const tab of store.tabs) {
			tab.contentContext.dispose();
		}
	});

	return (
		<BrowserRootContext.Provider
			value={{
				tabs: () => store.tabs,
				activeTabId: () => store.activeTabId,
				activeTab: () => store.tabs.find((tab) => tab.tabId === store.activeTabId),
				getTabContentContext,
				setActiveTab,
				createTab,
				closeTab,
			}}
		>
			{props.children}
		</BrowserRootContext.Provider>
	);
}

export namespace BrowserRoot {
	export type Props = BrowserRootProps;
}
