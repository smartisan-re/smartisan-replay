import { type Accessor, createContext, useContext } from "solid-js";
import type { BrowserTab, BrowserTabContent } from "./types";

export interface BrowserCreateTabOptions {
	title?: string;
	activate?: boolean;
}

export interface BrowserRootContextProps {
	tabs: Accessor<BrowserTab[]>;
	activeTabId: Accessor<string | undefined>;
	activeTab: Accessor<BrowserTab | undefined>;

	setActiveTab: (tabId: string) => void;
	createTab: (content: BrowserTabContent, options?: BrowserCreateTabOptions) => string;
	closeTab: (tabId: string) => void;
	updateTab: (tabId: string, patch: Partial<BrowserTab>) => void;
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
