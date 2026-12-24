import type { City } from "./model.ts";

function normalizedAdministrativeName(value: string): string {
	return value.trim().replace(/市$/, "");
}

export function getCityParentRegion(city: City): string | undefined {
	if (city.displayParentRegion === false) return undefined;

	const name = city.name.trim();
	const parentRegion = city.admin1?.trim() || city.country?.trim();
	if (!parentRegion) return undefined;

	return normalizedAdministrativeName(parentRegion) === normalizedAdministrativeName(name)
		? undefined
		: parentRegion;
}
