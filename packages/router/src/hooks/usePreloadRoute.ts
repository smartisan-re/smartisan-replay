import { usePreloadRoute as useSolidPreloadRoute } from "@solidjs/router";
import type { AnyRouteContract, RouteDestination } from "../types.ts";
import { buildHref, type SerializableRouteTarget } from "../utils/buildHref.ts";

export function usePreloadRoute<const Route extends AnyRouteContract>(
	route: Route,
): (url: RouteDestination<Route>, options?: { preloadData?: boolean }) => void;
export function usePreloadRoute(_route?: AnyRouteContract) {
	const preloadRoute = useSolidPreloadRoute();

	return (url: SerializableRouteTarget, options?: { preloadData?: boolean }) =>
		preloadRoute(buildHref(url), options);
}
