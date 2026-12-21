import { getChinaCity } from "./china-cities.ts";
import type { City } from "./model.ts";

export const DEFAULT_CITIES = [getChinaCity("1101"), getChinaCity("3101")] as const;
export const DEFAULT_CITY = DEFAULT_CITIES[0];

export const PRESET_CITIES: readonly City[] = [
	...DEFAULT_CITIES,
	getChinaCity("4401"),
	getChinaCity("4403"),
];
