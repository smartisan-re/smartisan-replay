import { createMemo, type JSX } from "solid-js";
import { type AppEntry, SystemContext, type SystemContextValue } from "./SystemContext.ts";

export interface SystemProviderProps {
	apps: readonly AppEntry[];
	children?: JSX.Element;
}

export function SystemProvider(props: SystemProviderProps): JSX.Element {
	const appsById = createMemo(
		() => new Map<string, AppEntry>(props.apps.map((app) => [app.metadata.id, app])),
	);
	const system: SystemContextValue = {
		apps: {
			getById: (id) => appsById().get(id),
			getByKey: (appKey) => props.apps.find((app) => app.metadata.appKey === appKey),
			parseUrl(href) {
				// Relative links would inherit the active app's key from the document URL.
				const rawHref = href.trim();
				if (!/^(?:https?:\/\/|\/(?!\/))/i.test(rawHref)) return undefined;

				const url = new URL(rawHref, document.baseURI);
				if (url.origin !== window.location.origin) return undefined;

				const match = /^\/([^/]+)(\/.*)?$/.exec(url.pathname);
				if (!match?.[1]) return undefined;

				return {
					appKey: decodeURIComponent(match[1]),
					href: (match[2] ?? "/") + url.search + url.hash,
				};
			},
		},
	};

	return <SystemContext.Provider value={system}>{props.children}</SystemContext.Provider>;
}
