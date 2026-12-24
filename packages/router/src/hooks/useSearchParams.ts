import {
	type NavigateOptions,
	type SearchParams,
	useSearchParams as useSolidSearchParams,
} from "@solidjs/router";
import type {
	AnyRouteContract,
	RouteNavigateOptions,
	RouteSearch,
	RouteSetSearchParams,
} from "../types.ts";

type SetSearchParams = Record<
	string,
	| string
	| readonly string[]
	| number
	| readonly number[]
	| boolean
	| readonly boolean[]
	| null
	| undefined
>;

export function useSearchParams<const Route extends AnyRouteContract>(
	route: Route,
): [
	Partial<RouteSearch<Route>>,
	(params: RouteSetSearchParams<Route>, options?: RouteNavigateOptions<Route>) => void,
];
export function useSearchParams(_route?: AnyRouteContract | string) {
	return useSolidSearchParams<SearchParams>() as unknown as [
		Partial<SearchParams>,
		(params: SetSearchParams, options?: Partial<NavigateOptions>) => void,
	];
}
