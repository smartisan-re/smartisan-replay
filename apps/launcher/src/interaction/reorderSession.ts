export interface ReorderSession<Location> {
	origin: Location;
	location: Location;
}

export function startReorderSession<Location>(location: Location): ReorderSession<Location> {
	return { origin: location, location };
}

export function updateReorderLocation<Location>(
	session: ReorderSession<Location>,
	location: Location,
): ReorderSession<Location> {
	return { ...session, location };
}
