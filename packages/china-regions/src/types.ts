interface ChinaRegionBase {
	id: string;
	parentId: string | null;
	level: 0 | 1 | 2;
	name: string;
	fullName: string;
	pinyinInitial: string;
	pinyin: string;
}

type Coordinates = { longitude: number; latitude: number } | { longitude: null; latitude: null };

export type ChinaRegion = ChinaRegionBase & Coordinates;

export interface ChinaPlace {
	id: `place:${string}`;
	parentRegionId: string;
	name: string;
	fullName: string;
	aliases: readonly string[];
	pinyin: string;
	longitude: number;
	latitude: number;
}

export type ChinaLocation = (ChinaRegion & { kind: "region" }) | (ChinaPlace & { kind: "place" });

export type ChinaLocationMatch = "exact" | "prefix" | "contains";

export interface ChinaLocationSearchResult {
	location: ChinaLocation;
	path: readonly string[];
	displayName: string;
	match: ChinaLocationMatch;
}

export interface SearchChinaLocationsOptions {
	limit?: number;
}
