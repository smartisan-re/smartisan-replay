import { getArchivePage } from "../../utils/archive";
import {
	TabContentComponentEnum,
	TabContentKindEnum,
	type TabContentComponentEnumType,
	type TabContentType,
} from "./types";

const LOCAL_PATH_PREFIX = "/local/";
const IFRAME_PATH = "/iframe";
const ARCHIVE_WEB_PATH = "/archive-web";

export function createNewTabContent(): TabContentType {
	return {
		kind: TabContentKindEnum.component,
		component: TabContentComponentEnum.new_tab_page,
	};
}

export function createIframeTabContent(url: string): TabContentType {
	return {
		kind: TabContentKindEnum.iframe,
		url,
	};
}

export function createArchiveWebTabContent(pageId: string): TabContentType {
	return {
		kind: TabContentKindEnum.archive_web,
		pageId,
	};
}

export function getInitialRouterPath(tabContent: TabContentType): string {
	switch (tabContent.kind) {
		case TabContentKindEnum.archive_web:
			return `${ARCHIVE_WEB_PATH}?pageId=${encodeURIComponent(tabContent.pageId)}`;
		case TabContentKindEnum.component:
			return `${LOCAL_PATH_PREFIX}${tabContent.component}`;
		case TabContentKindEnum.iframe:
			return `${IFRAME_PATH}?url=${encodeURIComponent(tabContent.url)}`;
	}
}

export function parseBrowserRoute(
	routerPathname: string,
	iframeUrlParam: string | undefined,
	archivePageIdParam: string | undefined,
): TabContentType {
	if (routerPathname.startsWith(LOCAL_PATH_PREFIX)) {
		const componentKey = routerPathname.slice(
			LOCAL_PATH_PREFIX.length,
		) as TabContentComponentEnumType;
		return { kind: TabContentKindEnum.component, component: componentKey };
	} else if (routerPathname === IFRAME_PATH) {
		return { kind: TabContentKindEnum.iframe, url: iframeUrlParam ?? "" };
	} else if (routerPathname === ARCHIVE_WEB_PATH) {
		return { kind: TabContentKindEnum.archive_web, pageId: archivePageIdParam ?? "" };
	} else {
		throw new Error(`Unrecognized browser route: ${routerPathname}`);
	}
}

export function getRouteDisplayUrl(route: TabContentType): string {
	switch (route.kind) {
		case TabContentKindEnum.archive_web:
			return getArchivePage(route.pageId)?.url ?? `archive-web://${route.pageId}`;
		case TabContentKindEnum.component:
			return `browser://${route.component}`;
		case TabContentKindEnum.iframe:
			return route.url;
	}
}
