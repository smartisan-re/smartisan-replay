import { createContext, useContext } from "solid-js";
import type { BrowserTabContentContext } from "../types";

export type TabContentRootContextProps = BrowserTabContentContext;

export const TabContentRootContext = createContext<TabContentRootContextProps | null>(null);

export function useTabContentRootContext() {
	const tabContentRootContext = useContext(TabContentRootContext);
	if (!tabContentRootContext) {
		throw new Error("useTabContentRootContext must be used within Browser.TabContent.Root");
	}
	return tabContentRootContext;
}

export namespace TabContentRootContext {
	export type Props = TabContentRootContextProps;
}
