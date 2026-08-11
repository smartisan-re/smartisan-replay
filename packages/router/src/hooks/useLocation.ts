import { type Location, useLocation as useSolidLocation } from "@solidjs/router";
import type { AnyRouteContract, RouteLocation } from "../types.ts";

export function useLocation<const Route extends AnyRouteContract>(
	route: Route,
): RouteLocation<Route>;
export function useLocation(_route?: AnyRouteContract | string): Location {
	return useSolidLocation();
}
