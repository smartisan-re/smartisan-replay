import { useResolvedPath as useSolidResolvedPath } from "@solidjs/router";
import type { Accessor } from "solid-js";
import type { AnyRouteContract, RouteDestination } from "../types.ts";
import { buildHref, type SerializableRouteTarget } from "../utils/buildHref.ts";

export function useResolvedPath<const Route extends AnyRouteContract>(
	route: Route,
	path: () => RouteDestination<Route>,
): Accessor<string | undefined>;
export function useResolvedPath(
	routeOrPath: AnyRouteContract | (() => SerializableRouteTarget),
	pathForRoute?: () => SerializableRouteTarget,
): Accessor<string | undefined> {
	const path = typeof routeOrPath === "function" ? routeOrPath : pathForRoute!;
	return useSolidResolvedPath(() => buildHref(path()));
}
