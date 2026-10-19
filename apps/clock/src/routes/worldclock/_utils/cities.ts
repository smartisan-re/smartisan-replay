import { WORLD_CLOCK_CITIES, type WorldClockCity } from "../../../utils/world-clock-cities";
import easterEggData from "../_data/easter-egg-cities.json";

export const MAX_WORLD_CLOCKS = 36;
export const EASTER_EGG_CITY_IDS: ReadonlySet<string> = new Set(
	easterEggData.map((city) => city.id),
);
const HIDDEN_CITY_IDS = new Set(["201001200", "201001034"]);
const EASTER_EGG_ENGLISH_NAMES: Record<string, string> = {
	CD: "No. 1 East Wangjing Road",
	CL: "Beijing Greenland Center",
	CMZW: "No.99 Mengzhuiwan Bystreet",
	CSM: "Shimao Plaza, Chengdu",
	CLT: "Longtan Industrial Park, Chengdu",
	CSMG: "China Digital Kingdom",
	CWJB: "No.1 North Wangjing Road",
};

function compareCities(left: WorldClockCity, right: WorldClockCity) {
	return left.sortKey < right.sortKey ? -1 : left.sortKey > right.sortKey ? 1 : 0;
}

export const SELECTABLE_CITIES: readonly WorldClockCity[] = WORLD_CLOCK_CITIES.filter(
	(city) => !HIDDEN_CITY_IDS.has(city.id),
).sort(compareCities);

export interface CitySection {
	letter: string;
	cities: readonly WorldClockCity[];
}

export const CITY_SECTIONS: readonly CitySection[] = Array.from(
	SELECTABLE_CITIES.reduce((sections, city) => {
		const letter = city.sortKey.charAt(0).toUpperCase();
		const cities = sections.get(letter) ?? [];
		cities.push(city);
		sections.set(letter, cities);
		return sections;
	}, new Map<string, WorldClockCity[]>()),
	([letter, cities]) => ({ letter, cities }),
);

function tokens(value: string): string[] {
	return (
		value
			.normalize("NFD")
			.replace(/\p{M}/gu, "")
			.toLowerCase()
			.replaceAll("-", "")
			.match(/[\p{L}\p{N}]+/gu) ?? []
	);
}

// Preserve the Android FTS priorities: city full/initials/suffixes, then country.
const SEARCH_ENTRIES = SELECTABLE_CITIES.map((city) => ({
	city,
	indexes: [
		city.search.city.full,
		city.search.city.abbreviation,
		city.search.city.partial,
		city.search.country.full,
		city.search.country.abbreviation,
		city.search.country.partial,
	].map(tokens),
}));

export function searchCities(query: string): readonly WorldClockCity[] {
	const trimmed = query.trim();
	const queryTokens = tokens(trimmed);
	if (queryTokens.length === 0) return [];
	const matches = SEARCH_ENTRIES.flatMap(({ city, indexes }) => {
		const priority = indexes.findIndex((index) =>
			queryTokens.every((queryToken, i) =>
				index.some((token) =>
					i === queryTokens.length - 1 ? token.startsWith(queryToken) : token === queryToken,
				),
			),
		);
		return priority === -1 ? [] : [{ city, priority }];
	});
	matches.sort(
		(left, right) => left.priority - right.priority || compareCities(left.city, right.city),
	);
	const easterEggs = easterEggData.filter((city) => {
		const normalized = trimmed.replaceAll("九十九", "99").replaceAll("一", "1");
		return (
			trimmed === city.name ||
			normalized === city.name ||
			trimmed === EASTER_EGG_ENGLISH_NAMES[city.id]
		);
	});
	return [...easterEggs, ...matches.map(({ city }) => city)];
}
