import type {
	AnchorProps,
	CustomResponse,
	Location,
	MatchFilters,
	NavigateProps as SolidNavigateProps,
	RouteMatch as SolidRouteMatch,
	RouterResponseInit,
} from "@solidjs/router";
import type { Accessor, JSX } from "solid-js";
import type {
	AnyRouteContract,
	RouteHash,
	RouteLocation,
	RouteNavigateOptions,
	RouteParams,
	RoutePath,
	RoutePathMatch,
	RouteSearch,
	RouteSetSearchParams,
	RouteState,
	RouteTarget,
	RouteTo,
} from "./types.ts";

export type RouteRegistryShape<Registry> = {
	[Key in keyof Registry]: AnyRouteContract;
};

export type RegisteredRoute<Registry extends RouteRegistryShape<Registry>> =
	Registry[keyof Registry];

export type RegisteredPattern<Registry extends RouteRegistryShape<Registry>> =
	RegisteredRoute<Registry> extends infer Route extends AnyRouteContract ? RouteTo<Route> : never;

type TargetForRoute<Route> = Route extends AnyRouteContract ? RouteTarget<Route> : never;

export type RegisteredRouteTarget<
	Registry extends RouteRegistryShape<Registry>,
	Pattern extends RegisteredPattern<Registry> = RegisteredPattern<Registry>,
> = TargetForRoute<RegisteredRouteForPattern<Registry, Pattern>>;

type RouteForPattern<Route, Pattern extends string> = Route extends AnyRouteContract
	? Pattern extends RouteTo<Route>
		? Route
		: never
	: never;

export type RegisteredRouteForPattern<
	Registry extends RouteRegistryShape<Registry>,
	Pattern extends string,
> = RouteForPattern<RegisteredRoute<Registry>, Pattern>;

type MatchForRoute<Route> = Route extends AnyRouteContract
	? Omit<SolidRouteMatch, "params" | "route"> & {
			readonly pattern: RouteTo<Route>;
			params: RouteParams<Route>;
			route: Omit<SolidRouteMatch["route"], "originalPath" | "pattern"> & {
				originalPath: RoutePath<Route>;
				pattern: RouteTo<Route>;
			};
		}
	: never;

export type RegisteredRouteMatch<Registry extends RouteRegistryShape<Registry>> = MatchForRoute<
	RegisteredRoute<Registry>
>;

export interface RegisteredUseCurrentMatches<Registry extends RouteRegistryShape<Registry>> {
	(): Accessor<RegisteredRouteMatch<Registry>[]>;
}

export interface RegisteredNavigator<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		to: { to: Pattern } & Omit<RegisteredRouteTarget<Registry, NoInfer<Pattern>>, "to">,
		options?: RouteNavigateOptions<RegisteredRouteForPattern<Registry, Pattern>>,
	): void;
	(delta: number): void;
}

export type RegisteredLinkTargetProps<
	Registry extends RouteRegistryShape<Registry>,
	Pattern extends RegisteredPattern<Registry>,
> = Omit<AnchorProps, "href" | "state"> & {
	href: { to: Pattern } & Omit<RegisteredRouteTarget<Registry, NoInfer<Pattern>>, "to">;
	state?: RouteState<RegisteredRouteForPattern<Registry, Pattern>>;
};

export interface RegisteredLink<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		props: RegisteredLinkTargetProps<Registry, Pattern>,
	): JSX.Element;
}

type RegisteredTargetHref<
	Registry extends RouteRegistryShape<Registry>,
	Pattern extends RegisteredPattern<Registry>,
> =
	| ({ to: Pattern } & Omit<RegisteredRouteTarget<Registry, NoInfer<Pattern>>, "to">)
	| ((args: {
			navigate: RegisteredNavigator<Registry>;
			location: Location;
	  }) => { to: Pattern } & Omit<RegisteredRouteTarget<Registry, NoInfer<Pattern>>, "to">);

export type RegisteredNavigateTargetProps<
	Registry extends RouteRegistryShape<Registry>,
	Pattern extends RegisteredPattern<Registry>,
> = Omit<SolidNavigateProps, "href" | "state"> & {
	href: RegisteredTargetHref<Registry, Pattern>;
	state?: RouteState<RegisteredRouteForPattern<Registry, Pattern>>;
};

export interface RegisteredNavigate<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		props: RegisteredNavigateTargetProps<Registry, Pattern>,
	): null;
}

export interface RegisteredRedirect<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		url: { to: Pattern } & Omit<RegisteredRouteTarget<Registry, NoInfer<Pattern>>, "to">,
		init?: number | RouterResponseInit,
	): CustomResponse<never>;
}

export interface RegisteredUseMatch<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		path: () => Pattern,
		matchFilters?: MatchFilters<Pattern>,
	): Accessor<RoutePathMatch<RegisteredRouteForPattern<Registry, Pattern>> | undefined>;
}

export interface RegisteredUseHash<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		pattern: Pattern,
	): Accessor<RouteHash<RegisteredRouteForPattern<Registry, Pattern>> | undefined>;
}

export interface RegisteredUseParams<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		pattern: Pattern,
	): RouteParams<RegisteredRouteForPattern<Registry, Pattern>>;
}

export interface RegisteredUseSearchParams<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		pattern: Pattern,
	): [
		Partial<RouteSearch<RegisteredRouteForPattern<Registry, Pattern>>>,
		(
			params: RouteSetSearchParams<RegisteredRouteForPattern<Registry, Pattern>>,
			options?: RouteNavigateOptions<RegisteredRouteForPattern<Registry, Pattern>>,
		) => void,
	];
}

export interface RegisteredUseLocation<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		pattern: Pattern,
	): RouteLocation<RegisteredRouteForPattern<Registry, Pattern>>;
}

type RegisteredTargetAccessor<
	Registry extends RouteRegistryShape<Registry>,
	Pattern extends RegisteredPattern<Registry>,
> = () => { to: Pattern } & Omit<RegisteredRouteTarget<Registry, NoInfer<Pattern>>, "to">;

export interface RegisteredUseHref<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		to: () =>
			| ({ to: Pattern } & Omit<RegisteredRouteTarget<Registry, NoInfer<Pattern>>, "to">)
			| undefined,
	): Accessor<string | undefined>;
}

export interface RegisteredUseResolvedPath<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		path: RegisteredTargetAccessor<Registry, Pattern>,
	): Accessor<string | undefined>;
}

export interface RegisteredPreloadRoute<Registry extends RouteRegistryShape<Registry>> {
	<const Pattern extends RegisteredPattern<Registry>>(
		url: { to: Pattern } & Omit<RegisteredRouteTarget<Registry, NoInfer<Pattern>>, "to">,
		options?: { preloadData?: boolean },
	): void;
}

export interface RouterApi<Registry extends RouteRegistryShape<Registry>> {
	Link: RegisteredLink<Registry>;
	Navigate: RegisteredNavigate<Registry>;
	redirect: RegisteredRedirect<Registry>;
	useCurrentMatches: RegisteredUseCurrentMatches<Registry>;
	useHash: RegisteredUseHash<Registry>;
	useHref: RegisteredUseHref<Registry>;
	useLocation: RegisteredUseLocation<Registry>;
	useMatch: RegisteredUseMatch<Registry>;
	useNavigate: () => RegisteredNavigator<Registry>;
	useParams: RegisteredUseParams<Registry>;
	usePreloadRoute: () => RegisteredPreloadRoute<Registry>;
	useResolvedPath: RegisteredUseResolvedPath<Registry>;
	useSearchParams: RegisteredUseSearchParams<Registry>;
}
