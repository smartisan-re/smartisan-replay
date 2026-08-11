import {
	Route as SolidRoute,
	type MatchFilters,
	type RoutePreloadFuncArgs as SolidRoutePreloadFuncArgs,
	type RouteProps as SolidRouteProps,
} from "@solidjs/router";
import { splitProps, type Component, type JSX } from "solid-js";
import type { AnyRouteContract, RouteLocation, RouteParams, RoutePath } from "./types.ts";

export interface RoutePreloadFuncArgs<Route extends AnyRouteContract> extends Omit<
	SolidRoutePreloadFuncArgs,
	"params" | "location"
> {
	params: RouteParams<Route>;
	location: RouteLocation<Route>;
}

export type RoutePreloadFunc<Route extends AnyRouteContract, Data = unknown> = (
	args: RoutePreloadFuncArgs<Route>,
) => Data;

export interface RouteSectionProps<Route extends AnyRouteContract, Data = unknown> {
	params: RouteParams<Route>;
	location: RouteLocation<Route>;
	data: Data;
	children?: JSX.Element;
}

export type RouteProps<Route extends AnyRouteContract, Data = unknown> = Omit<
	SolidRouteProps<RoutePath<Route>, Data>,
	"path" | "preload" | "load" | "component" | "matchFilters"
> & {
	route: Route;
	preload?: RoutePreloadFunc<Route, Data>;
	component?: Component<RouteSectionProps<Route, Data>>;
	matchFilters?: MatchFilters<RoutePath<Route>>;
};

export function Route<const Contract extends AnyRouteContract, Data = unknown>(
	props: RouteProps<Contract, Data>,
) {
	const [local, others] = splitProps(props, ["route"]);
	const solidProps = others as unknown as SolidRouteProps<string, Data>;

	return <SolidRoute {...solidProps} path={local.route.path} />;
}
