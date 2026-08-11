import type { Params, SearchParams } from "@solidjs/router";
import type { ParamsForPath, RouteContract } from "./types.ts";

export interface RouteContractDefinition<Path extends string, To extends string> {
	path: Path;
	to: To;
}

function createRouteContract<
	const Path extends string,
	const To extends string,
	RouteParams extends Params = ParamsForPath<To>,
	RouteSearch extends SearchParams = Record<never, never>,
	RouteHash extends string = never,
	RouteState = unknown,
>(path: Path, to: To): RouteContract<Path, To, RouteParams, RouteSearch, RouteHash, RouteState> {
	const contract = {
		path,
		to,
		withTypes: () => contract,
	};

	return contract as unknown as RouteContract<
		Path,
		To,
		RouteParams,
		RouteSearch,
		RouteHash,
		RouteState
	>;
}

export function defineRoute<const Path extends string>(
	path: Path,
): RouteContract<Path, Path, ParamsForPath<Path>>;
export function defineRoute<const Path extends string, const To extends string>(
	definition: RouteContractDefinition<Path, To>,
): RouteContract<Path, To, ParamsForPath<To>>;
export function defineRoute(
	pathOrDefinition: string | RouteContractDefinition<string, string>,
): RouteContract<string> {
	if (typeof pathOrDefinition === "string") {
		return createRouteContract(pathOrDefinition, pathOrDefinition);
	}

	return createRouteContract(pathOrDefinition.path, pathOrDefinition.to);
}
