import { type NavigateOptions, useNavigate as useSolidNavigate } from "@solidjs/router";
import type { AnyRouteContract, RouteNavigator } from "../types.ts";
import { buildHref, type SerializableRouteTarget } from "../utils/buildHref.ts";

export function useNavigate<const Route extends AnyRouteContract>(
	route: Route,
): RouteNavigator<Route>;
export function useNavigate(_route?: AnyRouteContract): unknown {
	const navigate = useSolidNavigate();

	return (to: number | SerializableRouteTarget, options?: Partial<NavigateOptions>) => {
		if (typeof to === "number") return navigate(to);
		return navigate(buildHref(to), options);
	};
}
