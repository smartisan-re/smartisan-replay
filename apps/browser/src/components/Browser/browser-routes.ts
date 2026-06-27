import {
	TabContentComponentEnum,
	TabContentKindEnum,
	type TabContentComponentEnumType,
	type TabContentType,
} from "./types";

const LOCAL_PATH_PREFIX = "/local/";
const IFRAME_PATH = "/iframe";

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

export function getInitialRouterPath(tabContent: TabContentType): string {
	switch (tabContent.kind) {
		case TabContentKindEnum.component:
			return `${LOCAL_PATH_PREFIX}${tabContent.component}`;
		case TabContentKindEnum.iframe:
			return `${IFRAME_PATH}?url=${encodeURIComponent(tabContent.url)}`;
	}
}

export function parseBrowserRoute(
	routerPathname: string,
	iframeUrlParam: string | undefined,
): TabContentType {
	if (routerPathname.startsWith(LOCAL_PATH_PREFIX)) {
		const componentKey = routerPathname.slice(
			LOCAL_PATH_PREFIX.length,
		) as TabContentComponentEnumType;
		return { kind: TabContentKindEnum.component, component: componentKey };
	} else if (routerPathname === IFRAME_PATH) {
		return { kind: TabContentKindEnum.iframe, url: iframeUrlParam ?? "" };
	} else {
		throw new Error(`Unrecognized browser route: ${routerPathname}`);
	}
}

export function getRouteDisplayUrl(route: TabContentType): string {
	switch (route.kind) {
		case TabContentKindEnum.component:
			return `browser://${route.component}`;
		case TabContentKindEnum.iframe:
			return route.url;
	}
}
