import { type Params, useParams as useSolidParams } from "@solidjs/router";
import type { AnyRouteContract, RouteParams } from "../types.ts";

export function useParams<const Route extends AnyRouteContract>(route: Route): RouteParams<Route>;
export function useParams(_route?: AnyRouteContract | string): Params {
	return useSolidParams<Params>();
}
