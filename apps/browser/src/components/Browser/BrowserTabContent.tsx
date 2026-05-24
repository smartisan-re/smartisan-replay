import { MemoryRouter, Route } from "@solidjs/router";
import { Show } from "solid-js";
import { localComponents } from "../../utils/localComponents";
import { useBrowserRootContext } from "./BrowserRootContext";
import type { BrowserTab } from "./types";

export function BrowserTabContent() {
	const context = useBrowserRootContext();
	return (
		<Show when={context.activeTab()} keyed>
			{(activeTab) => <BrowserTabContentBody tab={activeTab} />}
		</Show>
	);
}

interface BrowserTabContentBodyProps {
	tab: BrowserTab;
}

function BrowserTabContentBody(props: BrowserTabContentBodyProps) {
	const content = props.tab.content;
	switch (content.kind) {
		case "iframe":
			return <iframe src={content.url} title={props.tab.title} />;
		case "local": {
			const LocalComponent = localComponents[content.componentKey];
			return (
				<MemoryRouter>
					<Route path="/" component={LocalComponent} />
				</MemoryRouter>
			);
		}
	}
}
