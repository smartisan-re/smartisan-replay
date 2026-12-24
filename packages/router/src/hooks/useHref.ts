import { useHref as useSolidHref } from "@solidjs/router";
import type { Accessor } from "solid-js";
import type { AnyRouteContract, RouteDestination } from "../types.ts";
import { buildHref, type SerializableRouteTarget } from "../utils/buildHref.ts";

export function useHref<const Route extends AnyRouteContract>(
	route: Route,
	to: () => RouteDestination<Route> | undefined,
): Accessor<string | undefined>;
export function useHref(
	routeOrTo: AnyRouteContract | (() => SerializableRouteTarget | undefined),
	toForRoute?: () => SerializableRouteTarget | undefined,
): Accessor<string | undefined> {
	const to = typeof routeOrTo === "function" ? routeOrTo : toForRoute!;
	return useSolidHref(() => {
		const destination = to();
		return destination === undefined ? undefined : buildHref(destination);
	});
}
