import { searchWorldCities } from "@sos/world-cities";
import type { City } from "./model.ts";

export function searchWorldWeatherCities(query: string, limit: number): City[] {
	return searchWorldCities(query, limit).map((city) => ({
		id: `world-${city.id}`,
		name: city.name,
		latitude: city.latitude,
		longitude: city.longitude,
		timezone: city.timezone,
		country: city.country,
	}));
}
