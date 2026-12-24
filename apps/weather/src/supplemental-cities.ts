import type { City } from "./model.ts";

interface SupplementalCity {
	city: City;
	searchTerms: readonly string[];
}

const beijingChaoyangWeatherLocation = {
	latitude: 39.92028,
	longitude: 116.4375,
	timezone: "Asia/Shanghai",
	country: "中国",
} as const;

const chengduWeatherLocation = {
	latitude: 30.66667,
	longitude: 104.06667,
	timezone: "Asia/Shanghai",
	country: "中国",
	admin1: "成都",
	displayParentRegion: false,
} as const;

const beijingChaoyangEasterEggWeatherLocation = {
	...beijingChaoyangWeatherLocation,
	admin1: "北京",
	displayParentRegion: false,
} as const;

const supplementalCities: readonly SupplementalCity[] = [
	{
		// Weather city: 北京朝阳 (101010300)
		city: {
			id: "easter-egg-cn-beijing-wangjing-east-road-1",
			name: "望京东路1号",
			...beijingChaoyangEasterEggWeatherLocation,
		},
		searchTerms: ["望京东路1号", "望京东路一号", "No.1 East Wangjing Road"],
	},
	{
		// Weather city: 北京朝阳 (101010300)
		city: {
			id: "easter-egg-cn-beijing-greenland-center",
			name: "北京绿地中心",
			...beijingChaoyangEasterEggWeatherLocation,
		},
		searchTerms: ["北京绿地中心", "Beijing Greenland Center"],
	},
	{
		// Weather city: 北京朝阳 (101010300)
		city: {
			id: "easter-egg-cn-beijing-china-digital-kingdom",
			name: "中国数码港大厦",
			...beijingChaoyangEasterEggWeatherLocation,
		},
		searchTerms: ["中国数码港大厦", "China Digital Kingdom"],
	},
	{
		// Weather city: 北京朝阳 (101010300)
		city: {
			id: "easter-egg-cn-beijing-wangjing-north-road-1",
			name: "望京北路1号",
			...beijingChaoyangEasterEggWeatherLocation,
		},
		searchTerms: ["望京北路1号", "望京北路一号", "No.1 North Wangjing Road"],
	},
	{
		// Weather city: 成都 (101270101)
		city: {
			id: "easter-egg-cn-chengdu-mengzhuiwan-bystreet-99",
			name: "猛追湾横街99号",
			...chengduWeatherLocation,
		},
		searchTerms: ["猛追湾横街99号", "猛追湾横街九十九号", "No.99 Mengzhuiwan Bystreet"],
	},
	{
		// Weather city: 成都 (101270101)
		city: {
			id: "easter-egg-cn-chengdu-shimao-plaza",
			name: "成都世茂大厦",
			...chengduWeatherLocation,
		},
		searchTerms: ["成都世茂大厦", "Shimao Plaza, Chengdu"],
	},
	{
		// Weather city: 成都 (101270101)
		city: {
			id: "easter-egg-cn-chengdu-longtan-industrial-park",
			name: "成都龙潭工业园",
			...chengduWeatherLocation,
		},
		searchTerms: ["成都龙潭工业园", "Longtan Industrial Park, Chengdu"],
	},
];

function normalizeSearchTerm(value: string): string {
	return value.trim().toLocaleLowerCase();
}

export function searchSupplementalCities(query: string): City[] {
	const normalizedQuery = normalizeSearchTerm(query);
	if (normalizedQuery.length === 0) return [];

	return supplementalCities.flatMap(({ city, searchTerms }) => {
		const matches = searchTerms.some((term) => normalizeSearchTerm(term) === normalizedQuery);

		return matches ? [city] : [];
	});
}
