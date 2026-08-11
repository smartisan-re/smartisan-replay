import { getChinaLocationById, searchChinaLocations, type ChinaLocation } from "@sos/china-regions";
import type { City } from "./model.ts";

function cityId(location: ChinaLocation): string {
	return `china-${location.id.replace(":", "-")}`;
}

function isRegionGroup(id: string): boolean {
	return id === "5001" || id === "5002";
}

function parentRegionName(location: ChinaLocation): string | undefined {
	let current = location;
	while (true) {
		const parentId = current.kind === "region" ? current.parentId : current.parentRegionId;
		if (parentId === null) return undefined;
		current = getChinaLocationById(parentId)!;
		if (current.fullName !== location.fullName && !isRegionGroup(current.id)) {
			return current.fullName;
		}
	}
}

function toCity(location: ChinaLocation): City | undefined {
	if (location.latitude === null || location.longitude === null) return undefined;

	return {
		id: cityId(location),
		name: location.name,
		latitude: location.latitude,
		longitude: location.longitude,
		timezone: "auto",
		country: "中国",
		admin1: parentRegionName(location),
	};
}

export function getChinaCity(locationId: string): City {
	const location = getChinaLocationById(locationId)!;
	const city = toCity(location);
	if (city === undefined) throw new Error(`中国地点 ${locationId} 没有中心坐标`);
	return city;
}

export function searchChinaCities(query: string, limit: number): City[] {
	return searchChinaLocations(query, { limit: Number.POSITIVE_INFINITY })
		.filter(({ location }) => {
			if (location.kind !== "region") return true;
			// 省级记录只保留直辖市和港澳，不把整个省、自治区作为天气地点。
			if (location.level === 0) return ["11", "12", "31", "50", "81", "82"].includes(location.id);
			// 重庆城区、重庆郊县是区县分组，不是独立的天气地点。
			return !isRegionGroup(location.id);
		})
		.flatMap((result) => {
			const city = toCity(result.location);
			return city === undefined ? [] : [city];
		})
		.slice(0, limit);
}
