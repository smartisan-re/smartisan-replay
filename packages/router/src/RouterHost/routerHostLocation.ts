import type { RouterHostLocation } from "../history/createRouterHostCoordinator.ts";

export const ROUTER_HOST_BOUNDARY_HREF = "/";

export function encodeRouterHostLocation(location: RouterHostLocation): string {
	return `/${encodeURIComponent(location.scopeKey)}${location.href}`;
}

export function decodeRouterHostLocation(url: URL): RouterHostLocation | undefined {
	const match = /^\/([^/]+)(\/.*)?$/.exec(url.pathname);
	if (!match?.[1]) return undefined;

	return {
		scopeKey: decodeURIComponent(match[1]),
		href: `${match[2] ?? "/"}${url.search}${url.hash}`,
	};
}
