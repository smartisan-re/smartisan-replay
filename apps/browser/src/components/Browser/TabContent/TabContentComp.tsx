import { useLocation } from "@solidjs/router";
import { createEffect, createMemo, Match, Show, Switch } from "solid-js";
import { getArchivePage, warnIfArchiveSizeMismatch } from "../../../utils/archive";
import { ReplayWebPage } from "../../ArchiveWebPage/ReplayWebPage";
import { NewTabPage } from "../../NewTabPage";
import { parseBrowserRoute } from "../browser-routes";
import { TabContentComponentEnum, TabContentKindEnum } from "../types";
import { useTabContentRootContext } from "./TabContentRootContext";

const LOCAL_COMPONENTS = {
	[TabContentComponentEnum.new_tab_page]: NewTabPage,
} as const;

export function TabContentComp() {
	const tabContentRootContext = useTabContentRootContext();
	return (
		<Show when={!tabContentRootContext.isRefreshing()}>
			<TabContentCompImlp />
		</Show>
	);
}

function TabContentCompImlp() {
	const location = useLocation();
	const route = createMemo(() =>
		parseBrowserRoute(
			location.pathname,
			location.query.url as string | undefined,
			location.query.pageId as string | undefined,
		),
	);

	return (
		<Switch>
			<Match
				when={(() => {
					const currentRoute = route();
					return currentRoute.kind === TabContentKindEnum.archive_web
						? currentRoute.pageId
						: undefined;
				})()}
			>
				{(pageId) => <ArchiveWebTabContent pageId={pageId()} />}
			</Match>
			<Match
				when={(() => {
					const currentRoute = route();
					return currentRoute.kind === TabContentKindEnum.iframe ? currentRoute.url : undefined;
				})()}
			>
				{(iframeUrl) => <IframeTabContent url={iframeUrl()} />}
			</Match>
			<Match
				when={(() => {
					const currentRoute = route();
					return currentRoute.kind === TabContentKindEnum.component
						? LOCAL_COMPONENTS[currentRoute.component]
						: undefined;
				})()}
			>
				{(LocalComponent) => {
					const Component = LocalComponent();
					return <Component />;
				}}
			</Match>
		</Switch>
	);
}

interface ArchiveWebTabContentProps {
	pageId: string;
}

function ArchiveWebTabContent(props: ArchiveWebTabContentProps) {
	const tabContentRootContext = useTabContentRootContext();
	const page = createMemo(() => getArchivePage(props.pageId));

	createEffect(() => {
		tabContentRootContext.setTitle(page()?.title ?? "归档页面");
	});

	createEffect(() => {
		const archivePage = page();
		if (archivePage) {
			void warnIfArchiveSizeMismatch(archivePage);
		}
	});

	return (
		<Show when={page()} fallback={<div>找不到归档页面</div>}>
			{(archivePage) => (
				<Show when={archivePage().source} fallback={<div>归档文件来源未配置</div>}>
					<ReplayWebPage
						source={archivePage().source}
						url={archivePage().replayUrl}
						ts={archivePage().ts}
						embed="replayonly"
					/>
				</Show>
			)}
		</Show>
	);
}

interface IframeTabContentProps {
	url: string;
}

function IframeTabContent(props: IframeTabContentProps) {
	const tabContentRootContext = useTabContentRootContext();
	const fallbackTitle = createMemo(() => getUrlHost(props.url));

	function updateTitleFromIframe(iframe: HTMLIFrameElement): void {
		tabContentRootContext.setTitle(readIframeTitle(iframe) ?? fallbackTitle());
	}

	createEffect(() => {
		tabContentRootContext.setTitle(fallbackTitle());
	});

	return (
		<iframe
			src={props.url}
			style={{ "inline-size": "100%", "block-size": "100%", border: "0" }}
			onLoad={(event) => updateTitleFromIframe(event.currentTarget)}
		/>
	);
}

function readIframeTitle(iframe: HTMLIFrameElement): string | undefined {
	try {
		return iframe.contentDocument?.title.trim() || undefined;
	} catch {
		return undefined;
	}
}

function getUrlHost(url: string): string {
	try {
		return new URL(url).host || url;
	} catch {
		return url;
	}
}
