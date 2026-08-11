import { getChinaCity } from "./china-cities.ts";
import type { City } from "./model.ts";

const PRESET_CITY_IDS = ["1101", "3101", "4401", "4403"] as const;

export const PRESET_CITIES: readonly City[] = PRESET_CITY_IDS.map(getChinaCity);

export const DEFAULT_CITY = PRESET_CITIES[0]!;
