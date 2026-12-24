import type { MemoryHistory } from "@solidjs/router";
import type { Accessor, Setter } from "solid-js";

export const TabContentKindEnum = {
	archive_web: "archive_web",
	component: "component",
	iframe: "iframe",
} as const;

export type TabContentKindEnumType = (typeof TabContentKindEnum)[keyof typeof TabContentKindEnum];

export const TabContentComponentEnum = {
	new_tab_page: "new_tab_page",
} as const;

export type TabContentComponentEnumType =
	(typeof TabContentComponentEnum)[keyof typeof TabContentComponentEnum];

export type TabContentType =
	| { kind: typeof TabContentKindEnum.archive_web; pageId: string }
	| { kind: typeof TabContentKindEnum.component; component: TabContentComponentEnumType }
	| { kind: typeof TabContentKindEnum.iframe; url: string };

export interface BrowserTabContentContext {
	history: MemoryHistory;
	displayUrl: Accessor<string>;
	setDisplayUrl: Setter<string>;
	setTitle: (title: string) => void;
	isRefreshing: Accessor<boolean>;
	navigate: (content: TabContentType) => void;
	goBack: () => void;
	goForward: () => void;
	refresh: () => void;
	dispose: () => void;
}

export interface BrowserTab {
	tabId: string;
	title?: string;
	content: TabContentType;
	contentContext: BrowserTabContentContext;
}
