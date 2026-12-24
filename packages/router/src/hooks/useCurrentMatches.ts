import { type RouteMatch, useCurrentMatches as useSolidCurrentMatches } from "@solidjs/router";
import { createMemo, type Accessor } from "solid-js";

export interface CurrentRouteMatch extends RouteMatch {
	readonly pattern: string;
}

export function useCurrentMatches(): Accessor<CurrentRouteMatch[]> {
	const matches = useSolidCurrentMatches();
	return createMemo(() =>
		matches().map((match) => ({
			...match,
			pattern: match.route.pattern,
		})),
	);
}
