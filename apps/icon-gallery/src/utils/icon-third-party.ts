import thirdPartyIconList from "@sos/icons/icons.json";
import {
	type AppIconInfo,
	basename,
	buildScopedUrlMap,
	type DisplayItem,
	type IconVersion,
} from "./icon-shared";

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

const thirdPartyIconUrlMap = buildScopedUrlMap(thirdPartyIconModules, "icons");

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
