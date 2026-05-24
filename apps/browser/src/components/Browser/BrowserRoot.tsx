import { type JSX, onMount } from "solid-js";
import { createStore, produce } from "solid-js/store";
import { DEFAULT_NEW_TAB_CONTENT } from "../../utils/localComponents";
import { type BrowserCreateTabOptions, BrowserRootContext } from "./BrowserRootContext";
import type { BrowserTab, BrowserTabContent } from "./types";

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

/**
 * @deprecated
 */
function deriveTitleFromContent(content: BrowserTabContent): string {
	switch (content.kind) {
		case "iframe":
			return content.url;
		case "local":
			return content.componentKey;
	}
}

export function BrowserRoot(props: BrowserRootProps) {
	const [store, setStore] = createStore<BrowserRootStore>({
		tabs: [],
		activeTabId: undefined,
	});

	function createTab(content: BrowserTabContent, options?: BrowserCreateTabOptions): string {
		const tabId = generateTabId();
		const newTab: BrowserTab = {
			tabId,
			title: options?.title ?? deriveTitleFromContent(content),
			content,
		};
		const shouldActivate = options?.activate ?? true;
		setStore(
			produce((draft) => {
				draft.tabs.push(newTab);
				if (shouldActivate) {
					draft.activeTabId = tabId;
				}
			}),
		);
		return tabId;
	}

	function setActiveTab(tabId: string): void {
		setStore("activeTabId", tabId);
	}

	function closeTab(tabId: string): void {
		const closingIndex = store.tabs.findIndex((tab) => tab.tabId === tabId);
		if (closingIndex === -1) {
			return;
		}
		const wasActive = store.activeTabId === tabId;
		setStore(
			produce((draft) => {
				draft.tabs.splice(closingIndex, 1);
				if (wasActive) {
					const nextTab = draft.tabs[closingIndex] ?? draft.tabs[closingIndex - 1];
					draft.activeTabId = nextTab?.tabId;
				}
			}),
		);
		if (store.tabs.length === 0) {
			createTab(DEFAULT_NEW_TAB_CONTENT);
		}
	}

	function updateTab(tabId: string, patch: Partial<BrowserTab>): void {
		setStore("tabs", (tab) => tab.tabId === tabId, patch);
	}

	onMount(() => {
		if (store.tabs.length === 0) {
			createTab(DEFAULT_NEW_TAB_CONTENT);
		}
	});

	return (
		<BrowserRootContext.Provider
			value={{
				tabs: () => store.tabs,
				activeTabId: () => store.activeTabId,
				activeTab: () => store.tabs.find((tab) => tab.tabId === store.activeTabId),
				setActiveTab,
				createTab,
				closeTab,
				updateTab,
			}}
		>
			{props.children}
		</BrowserRootContext.Provider>
	);
}

export namespace BrowserRoot {
	export type Props = BrowserRootProps;
}
