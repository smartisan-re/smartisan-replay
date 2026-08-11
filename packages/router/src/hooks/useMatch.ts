import { type MatchFilters, type PathMatch, useMatch as useSolidMatch } from "@solidjs/router";
import type { Accessor } from "solid-js";
import type { AnyRouteContract, RouteMatchFilters, RoutePathMatch } from "../types.ts";

export function useMatch<const Route extends AnyRouteContract>(
	route: Route,
	matchFilters?: RouteMatchFilters<Route>,
): Accessor<RoutePathMatch<Route> | undefined>;
export function useMatch(
	routeOrPath: AnyRouteContract | (() => string),
	matchFilters?: MatchFilters,
): Accessor<PathMatch | undefined> {
	if (typeof routeOrPath === "function") {
		return useSolidMatch(routeOrPath, matchFilters);
	}

	return useSolidMatch(() => routeOrPath.to, matchFilters);
}
