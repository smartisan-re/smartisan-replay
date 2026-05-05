export interface IconEntry {
	filename: string;
	comment?: string;
	md5?: string;
	from?: string;
	duplicated?: boolean;
	last_update_time?: string;
}

export interface AppIconInfo {
	name: string;
	comment?: string;
	icons: IconEntry[];
}

export interface CommonIconInfo {
	name: Record<string, string>;
	logo: string[];
}

export interface IconVersion {
	src: string | undefined;
	label: string;
}

export interface Icon {
	name: string;
	src: string;
	variants: {
		src: string;
		from?: string;
		updateAt?: string;
		comment?: string;
	}[];
}

export function basename(path: string) {
	return path.split("/").pop() ?? path;
}

export function buildFlatUrlMap(modules: Record<string, string>) {
	return new Map(
		Object.entries(modules).map(([filePath, url]) => [filePath.split("/").pop()!, url]),
	);
}

export function buildScopedUrlMap(modules: Record<string, string>, rootSegment: string) {
	const map = new Map<string, string>();
	for (const [filePath, url] of Object.entries(modules)) {
		const idx = filePath.indexOf(`/${rootSegment}/`);
		if (idx === -1) continue;
		const rel = filePath.slice(idx + rootSegment.length + 2);
		map.set(rel, url);
		const base = filePath.split("/").pop()!;
		if (!map.has(base)) map.set(base, url);
	}
	return map;
}
