import { type Accessor, createContext, useContext } from "solid-js";
import type { BrowserTab, BrowserTabContentContext, TabContentType } from "./types";

export interface BrowserRootContextProps {
	tabs: Accessor<BrowserTab[]>;
	activeTabId: Accessor<string | undefined>;
	activeTab: Accessor<BrowserTab | undefined>;
	getTabContentContext: (tabId: string) => BrowserTabContentContext | undefined;

	setActiveTab: (tabId: string) => void;
	createTab: (tab: TabContentType) => string;
	closeTab: (tabId: string) => void;
}

export const BrowserRootContext = createContext<BrowserRootContextProps | null>(null);

export function useBrowserRootContext() {
	const context = useContext(BrowserRootContext);
	if (!context) {
		throw new Error("useBrowserRootContext must be used within BrowserRootContext");
	}
	return context;
}

export namespace BrowserRootContext {
	export type Props = BrowserRootContextProps;
}
