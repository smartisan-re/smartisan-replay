import { createSignal } from "solid-js";
import type { City } from "./model";
import { DEFAULT_CITIES } from "./preset-cities.ts";

const [cities, setCities] = createSignal<City[]>([...DEFAULT_CITIES]);

export { cities };

export type AppendCityResult =
	| { status: "added"; city: City }
	| { status: "already-added"; city: City };

export function appendCity(candidate: City): AppendCityResult {
	const existing = cities().find((city) => city.id === candidate.id);
	if (existing) return { status: "already-added", city: existing };

	setCities((currentCities) => [...currentCities, candidate]);
	return { status: "added", city: candidate };
}
