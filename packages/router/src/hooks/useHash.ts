import { useLocation as useSolidLocation } from "@solidjs/router";
import { createMemo, type Accessor } from "solid-js";
import type { AnyRouteContract, RouteHash } from "../types.ts";
import { parseHash } from "../utils/hash.ts";

export function useHash<const Route extends AnyRouteContract>(
	route: Route,
): Accessor<RouteHash<Route> | undefined>;
export function useHash(_route?: AnyRouteContract | string): Accessor<string | undefined> {
	const location = useSolidLocation();
	return createMemo(() => parseHash(location.hash));
}
