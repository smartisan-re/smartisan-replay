import { createMemo, createSignal, type Accessor } from "solid-js";
import type { City } from "../../../model.ts";
import { Services } from "../../../services/index.ts";

export type CitySearchState =
	| { status: "idle" }
	| { status: "results"; cities: readonly City[] }
	| { status: "empty" };

export interface CitySearchController {
	query: Accessor<string>;
	state: Accessor<CitySearchState>;
	updateQuery: (value: string) => void;
	reset: () => void;
}

export function createCitySearch(): CitySearchController {
	const [query, setQuery] = createSignal("");
	const state = createMemo<CitySearchState>(() => {
		const normalized = query().trim();
		if (normalized.length === 0) return { status: "idle" };
		const cities = Services.SearchCities.Query({ query: normalized });
		return cities.length > 0 ? { status: "results", cities } : { status: "empty" };
	});

	return { query, state, updateQuery: setQuery, reset: () => setQuery("") };
}
