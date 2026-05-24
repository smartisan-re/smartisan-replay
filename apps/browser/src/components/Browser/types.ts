import type { BrowserLocalComponentKey } from "../../utils/localComponents";

export type BrowserTabContent =
	| { kind: "iframe"; url: string }
	| { kind: "local"; componentKey: BrowserLocalComponentKey };

export interface BrowserTab {
	tabId: string;
	title: string;
	content: BrowserTabContent;
}
