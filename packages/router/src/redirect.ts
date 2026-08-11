import {
	redirect as solidRedirect,
	type CustomResponse,
	type RouterResponseInit,
} from "@solidjs/router";
import type { AnyRouteContract, RouteDestination } from "./types.ts";
import { buildHref, type SerializableRouteTarget } from "./utils/buildHref.ts";

export function redirect<const Route extends AnyRouteContract>(
	route: Route,
	url: RouteDestination<Route>,
	init?: number | RouterResponseInit,
): CustomResponse<never>;
export function redirect(
	routeOrUrl: AnyRouteContract | SerializableRouteTarget,
	urlOrInit?: SerializableRouteTarget | number | RouterResponseInit,
	init?: number | RouterResponseInit,
): CustomResponse<never> {
	if (typeof routeOrUrl === "object" && "path" in routeOrUrl) {
		return solidRedirect(buildHref(urlOrInit as SerializableRouteTarget), init);
	}

	return solidRedirect(buildHref(routeOrUrl), urlOrInit as number | RouterResponseInit | undefined);
}
