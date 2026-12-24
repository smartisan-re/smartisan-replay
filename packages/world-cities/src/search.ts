import { worldCities } from "./cities.ts";
import type { WorldCity } from "./types.ts";

function normalize(value: string): string {
	return value
		.normalize("NFD")
		.replace(/\p{M}/gu, "")
		.toLowerCase()
		.replace(/[\s.'’,-]+/g, "");
}

const searchEntries = worldCities.map((city) => ({
	city,
	names: [city.name, city.sourceName].map(normalize),
}));

export function searchWorldCities(query: string, limit = 20): WorldCity[] {
	const normalized = normalize(query);
	if (!normalized) return [];

	return searchEntries
		.map(({ city, names }) => ({
			city,
			score: names.includes(normalized)
				? 0
				: names.some((name) => name.startsWith(normalized))
					? 1
					: names.some((name) => name.includes(normalized))
						? 2
						: -1,
		}))
		.filter(({ score }) => score !== -1)
		.sort((left, right) => left.score - right.score)
		.slice(0, limit)
		.map(({ city }) => city);
}
