import thirdPartyIconList from "@sos/icons/icons.json";
import systemCommonIconList from "@sos/icons/os_common_icon.json";
import systemIconList from "@sos/icons/os_icons.json";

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

export interface DisplayItem {
	key: string;
	name: string;
	title: string;
	src: string | undefined;
	versions: IconVersion[];
}

// System icons live in os_icons/ (flat), common icons in os_common_icon/ (flat),
// third-party icons span several versioned folders referenced by icons.json.
const systemIconModules = import.meta.glob<string>("../../../icons/icons/os_icons/*.png", {
	eager: true,
	import: "default",
	query: "?url",
});
const systemCommonIconModules = import.meta.glob<string>(
	"../../../icons/icons/os_common_icon/*.png",
	{ eager: true, import: "default", query: "?url" },
);
const thirdPartyIconModules = import.meta.glob<string>(
	[
		"../../../icons/icons/icons/*.png",
		"../../../icons/icons/icons_0.6.3/*.png",
		"../../../icons/icons/icons_0.9.2/*.png",
		"../../../icons/icons/icons_0.9.9.3/*.png",
		"../../../icons/icons/icons_t1-1.1.0-2014092818/*.png",
		"../../../icons/icons/icons_t1-1.3.2-2014123015/*.png",
	],
	{ eager: true, import: "default", query: "?url" },
);

function buildFlatUrlMap(modules: Record<string, string>) {
	// key by basename (these folders are flat)
	return new Map(
		Object.entries(modules).map(([filePath, url]) => [filePath.split("/").pop()!, url]),
	);
}

function buildScopedUrlMap(modules: Record<string, string>, rootSegment: string) {
	// key by "<folder>/<basename>" relative to rootSegment, matching JSON filenames
	const map = new Map<string, string>();
	for (const [filePath, url] of Object.entries(modules)) {
		const idx = filePath.indexOf(`/${rootSegment}/`);
		if (idx === -1) continue;
		const rel = filePath.slice(idx + rootSegment.length + 2); // skip "/icons/"
		map.set(rel, url);
		const base = filePath.split("/").pop()!;
		if (!map.has(base)) map.set(base, url);
	}
	return map;
}

const systemIconUrlMap = buildFlatUrlMap(systemIconModules);
const systemCommonIconUrlMap = buildFlatUrlMap(systemCommonIconModules);
const thirdPartyIconUrlMap = buildScopedUrlMap(thirdPartyIconModules, "icons");

function basename(path: string) {
	return path.split("/").pop() ?? path;
}

export function getSystemIconItems(): DisplayItem[] {
	return Object.entries(systemIconList as Record<string, AppIconInfo>).map(([pkg, info]) => {
		const versions: IconVersion[] = info.icons.map((ic) => ({
			src: systemIconUrlMap.get(basename(ic.filename)),
			label: ic.filename,
		}));
		return {
			key: pkg,
			name: info.name,
			title: `${info.name} (${pkg})`,
			src: versions[0]?.src,
			versions,
		};
	});
}

export function getThirdPartyIconItems(): DisplayItem[] {
	return Object.entries(thirdPartyIconList as Record<string, AppIconInfo>).map(([pkg, info]) => {
		const versions: IconVersion[] = info.icons.map((ic) => ({
			src: thirdPartyIconUrlMap.get(ic.filename) ?? thirdPartyIconUrlMap.get(basename(ic.filename)),
			label: ic.filename + (ic.duplicated ? " (duplicated)" : ""),
		}));
		const primary = info.icons.findIndex((i) => !i.duplicated);
		return {
			key: pkg,
			name: info.name,
			title: `${info.name} (${pkg})`,
			src: versions[primary === -1 ? 0 : primary]?.src,
			versions,
		};
	});
}

export function getSystemCommonIconItems(): DisplayItem[] {
	return Object.entries(systemCommonIconList as Record<string, CommonIconInfo>).map(
		([id, info]) => {
			const name = info.name?.zh_CN ?? info.name?.en_US ?? id;
			const versions: IconVersion[] = (info.logo ?? []).map((url) => ({
				src: systemCommonIconUrlMap.get(basename(url)),
				label: basename(url),
			}));
			return {
				key: id,
				name,
				title: `${name} (${id})`,
				src: versions[0]?.src,
				versions,
			};
		},
	);
}
