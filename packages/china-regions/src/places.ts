import type { ChinaPlace } from "./types.ts";

export const chinaPlaces = [
	{
		id: "place:mazu-liedao",
		parentRegionId: "350122",
		name: "马祖列岛",
		fullName: "马祖列岛",
		aliases: ["马祖", "南竿", "南竿乡"],
		pinyin: "ma zu lie dao",
		longitude: 119.931128,
		latitude: 26.154321,
	},
] as const satisfies readonly ChinaPlace[];
