import { chinaPlaces } from "./places.ts";
import { chinaRegions } from "./regions.ts";
import type {
	ChinaLocation,
	ChinaLocationSearchResult,
	ChinaRegion,
	SearchChinaLocationsOptions,
} from "./types.ts";

const locations: readonly ChinaLocation[] = [
	...chinaRegions.map((region) => ({ kind: "region" as const, ...region })),
	...chinaPlaces.map((place) => ({ kind: "place" as const, ...place })),
];
const locationsById = new Map(locations.map((location) => [location.id, location]));
const regionsById = new Map(chinaRegions.map((region) => [region.id, region]));

function normalizeSearchText(value: string) {
	return value.trim().toLowerCase().replaceAll(/\s+/g, "");
}

function getPinyinInitials(pinyin: string) {
	return pinyin
		.split(/\s+/)
		.map((part) => part.charAt(0))
		.join("");
}

function getRegionPath(region: ChinaRegion) {
	const path = [region.fullName];
	let parentId = region.parentId;

	while (parentId !== null) {
		const parent = regionsById.get(parentId)!;
		path.unshift(parent.fullName);
		parentId = parent.parentId;
	}

	return path;
}

function getLocationPath(location: ChinaLocation) {
	if (location.kind === "region") return getRegionPath(location);
	return [...getRegionPath(regionsById.get(location.parentRegionId)!), location.fullName];
}

function getDisplayName(path: readonly string[]) {
	const parts: string[] = [];
	for (let index = path.length - 1; index >= 0; index -= 1) {
		const part = path[index]!;
		if (!parts.includes(part)) parts.push(part);
	}
	return parts.join("，");
}

function getLevelPriority(location: ChinaLocation) {
	if (location.kind === "place" || location.level === 1) return 0;
	if (location.level === 2) return 1;
	return 2;
}

function getMatch(location: ChinaLocation, query: string) {
	const names = [
		location.name,
		location.fullName,
		...(location.kind === "place" ? location.aliases : []),
	].map(normalizeSearchText);
	const pinyin = normalizeSearchText(location.pinyin);
	const initials = getPinyinInitials(location.pinyin);
	const searchableValues = [...names, pinyin, initials];

	if (names.includes(query)) return { match: "exact" as const, score: 0 };
	if (pinyin === query) return { match: "exact" as const, score: 1 };
	if (initials === query) return { match: "exact" as const, score: 2 };
	if (names.some((name) => name.startsWith(query))) {
		return { match: "prefix" as const, score: 3 };
	}
	if (pinyin.startsWith(query)) return { match: "prefix" as const, score: 4 };
	if (initials.startsWith(query)) return { match: "prefix" as const, score: 5 };
	if (searchableValues.some((value) => value.includes(query))) {
		return { match: "contains" as const, score: 6 };
	}
	return undefined;
}

export function getChinaLocationById(id: string) {
	return locationsById.get(id);
}

export function searchChinaLocations(
	query: string,
	options: SearchChinaLocationsOptions = {},
): ChinaLocationSearchResult[] {
	const normalizedQuery = normalizeSearchText(query);
	if (!normalizedQuery) return [];

	const results = locations
		.map((location) => {
			const matched = getMatch(location, normalizedQuery);
			return matched ? { location, ...matched } : undefined;
		})
		.filter((result) => result !== undefined)
		.sort(
			(left, right) =>
				left.score - right.score ||
				getLevelPriority(left.location) - getLevelPriority(right.location) ||
				left.location.pinyin.localeCompare(right.location.pinyin) ||
				left.location.id.localeCompare(right.location.id),
		)
		.map(({ location, match }) => {
			const path = getLocationPath(location);
			return { location, path, displayName: getDisplayName(path), match };
		});

	const displayNames = new Set<string>();
	return results
		.filter((result) => {
			if (displayNames.has(result.displayName)) return false;
			displayNames.add(result.displayName);
			return true;
		})
		.slice(0, options.limit ?? 20);
}
