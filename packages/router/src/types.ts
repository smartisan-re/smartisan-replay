import type {
	Location,
	MatchFilters,
	NavigateOptions,
	Params,
	PathMatch,
	SearchParams,
} from "@solidjs/router";

declare const routeContractType: unique symbol;

export interface RouteTypeOptions {
	params?: Params;
	search?: SearchParams;
	hash?: string;
	state?: unknown;
}

type SegmentParams<Segment extends string> = Segment extends `:${infer Name}?`
	? { [Key in Name]?: string }
	: Segment extends `:${infer Name}`
		? { [Key in Name]: string }
		: Segment extends `*${infer Name}`
			? Name extends ""
				? Record<never, never>
				: { [Key in Name]: string }
			: Record<never, never>;

type ExtractRouteParams<Path extends string> = Path extends `${infer Head}/${infer Tail}`
	? SegmentParams<Head> & ExtractRouteParams<Tail>
	: SegmentParams<Path>;

type Simplify<Value> = { [Key in keyof Value]: Value[Key] } & {};

export type ParamsForPath<Path extends string> = string extends Path
	? Params
	: Simplify<ExtractRouteParams<Path>> extends infer Result extends Params
		? Result
		: never;

type ConfigParams<Options, Fallback extends Params> = Options extends {
	params: infer Value extends Params;
}
	? Value
	: Fallback;

type ConfigSearch<Options, Fallback extends SearchParams> = Options extends {
	search: infer Value extends SearchParams;
}
	? Value
	: Fallback;

type ConfigHash<Options, Fallback extends string> = Options extends {
	hash: infer Value extends string;
}
	? Value
	: Fallback;

type ConfigState<Options, Fallback> = Options extends { state: infer Value } ? Value : Fallback;

export interface RouteContract<
	Path extends string,
	To extends string = Path,
	RouteParams extends Params = ParamsForPath<To>,
	RouteSearch extends SearchParams = Record<never, never>,
	RouteHash extends string = never,
	RouteState = unknown,
> {
	readonly path: Path;
	readonly to: To;
	readonly [routeContractType]: {
		readonly params: RouteParams;
		readonly search: RouteSearch;
		readonly hash: RouteHash;
		readonly state: RouteState;
	};
	withTypes<const Options extends RouteTypeOptions>(): RouteContract<
		Path,
		To,
		ConfigParams<Options, RouteParams>,
		ConfigSearch<Options, RouteSearch>,
		ConfigHash<Options, RouteHash>,
		ConfigState<Options, RouteState>
	>;
}

export type AnyRouteContract = RouteContract<string, string, Params, SearchParams, string, unknown>;

export type RoutePath<Route extends AnyRouteContract> = Route["path"];

export type RouteTo<Route extends AnyRouteContract> = Route["to"];

export type RouteParams<Route extends AnyRouteContract> = Route[typeof routeContractType]["params"];

export type RouteSearch<Route extends AnyRouteContract> = Route[typeof routeContractType]["search"];

export type RouteHash<Route extends AnyRouteContract> = Route[typeof routeContractType]["hash"];

export type RouteState<Route extends AnyRouteContract> = Route[typeof routeContractType]["state"];

export type RouteLocation<Route extends AnyRouteContract> = Omit<
	Location<RouteState<Route>>,
	"query"
> & {
	query: Partial<RouteSearch<Route>>;
};

export type RouteNavigateOptions<Route extends AnyRouteContract> = Partial<
	NavigateOptions<RouteState<Route>>
>;

export interface RouteNavigator<Route extends AnyRouteContract> {
	(to: RouteTarget<Route>, options?: RouteNavigateOptions<Route>): void;
	(delta: number): void;
}

export type RoutePathMatch<Route extends AnyRouteContract> = Omit<PathMatch, "params"> & {
	params: RouteParams<Route>;
};

export type RouteMatchFilters<Route extends AnyRouteContract> = MatchFilters<RouteTo<Route>>;

type SearchSetterValue<Value> =
	Exclude<Value, undefined> extends readonly (infer Item)[]
		? readonly Item[] | null | undefined
		: Exclude<Value, undefined> | null | undefined;

export type RouteSetSearchParams<Route extends AnyRouteContract> =
	string extends keyof RouteSearch<Route>
		? Record<string, string | readonly string[] | null | undefined>
		: {
				[Key in keyof RouteSearch<Route>]?: SearchSetterValue<RouteSearch<Route>[Key]>;
			};

type RequiredKeys<Value> = {
	[Key in keyof Value]-?: Record<never, never> extends Pick<Value, Key> ? never : Key;
}[keyof Value];

type ParamScalarInput<Value> =
	string extends Exclude<Value, undefined> ? string | number : Exclude<Value, undefined>;

type WildcardParamNames<Path extends string> = Path extends `${infer Head}/${infer Tail}`
	? WildcardParamNames<Head> | WildcardParamNames<Tail>
	: Path extends `*${infer Name}`
		? Name
		: never;

type ParamInput<Route extends AnyRouteContract, Key extends keyof RouteParams<Route>> =
	Key extends WildcardParamNames<RouteTo<Route>>
		?
				| ParamScalarInput<RouteParams<Route>[Key]>
				| readonly ParamScalarInput<RouteParams<Route>[Key]>[]
		: ParamScalarInput<RouteParams<Route>[Key]>;

export type RouteParamsInput<Route extends AnyRouteContract> = {
	[Key in keyof RouteParams<Route>]: ParamInput<Route, Key>;
};

type SearchScalarInput<Value> = Value extends string ? Value : never;

type SearchInput<Value> =
	Exclude<Value, undefined> extends readonly (infer Item)[]
		? readonly SearchScalarInput<Item>[] | null
		: SearchScalarInput<Exclude<Value, undefined>> | null;

export type RouteSearchInput<Route extends AnyRouteContract> = {
	[Key in keyof RouteSearch<Route>]: SearchInput<RouteSearch<Route>[Key]>;
};

type ParamsTarget<Route extends AnyRouteContract> = keyof RouteParams<Route> extends never
	? { params?: never }
	: RequiredKeys<RouteParams<Route>> extends never
		? { params?: RouteParamsInput<Route> }
		: { params: RouteParamsInput<Route> };

type SearchTarget<Route extends AnyRouteContract> = keyof RouteSearch<Route> extends never
	? { search?: never }
	: RequiredKeys<RouteSearch<Route>> extends never
		? { search?: RouteSearchInput<Route> }
		: { search: RouteSearchInput<Route> };

type HashTarget<Route extends AnyRouteContract> = [RouteHash<Route>] extends [never]
	? { hash?: never }
	: { hash?: RouteHash<Route> | null };

export type RouteTarget<Route extends AnyRouteContract> = {
	to: RouteTo<Route>;
} & ParamsTarget<Route> &
	SearchTarget<Route> &
	HashTarget<Route>;

export type RouteDestination<Route extends AnyRouteContract> = RouteTarget<Route>;
