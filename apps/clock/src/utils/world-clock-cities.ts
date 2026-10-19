import cityData from "../data/world-clock-cities.json";

interface SearchIndex {
	full: string;
	abbreviation: string;
	partial: string;
}

export interface WorldClockCity {
	id: string;
	name: string;
	country: string;
	timeZone: string;
	coordinates: readonly number[];
	sortKey: string;
	search: { city: SearchIndex; country: SearchIndex };
}

export const WORLD_CLOCK_CITIES: readonly WorldClockCity[] = cityData;
