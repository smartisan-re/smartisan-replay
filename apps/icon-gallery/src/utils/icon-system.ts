import systemIconList from "@sos/icons/os_icons.json";
import {
	type AppIconInfo,
	basename,
	buildFlatUrlMap,
	type DisplayItem,
	type IconVersion,
} from "./icon-shared";

const systemIconModules = import.meta.glob<string>("../../../icons/icons/os_icons/*.png", {
	eager: true,
	import: "default",
	query: "?url",
});

const systemIconUrlMap = buildFlatUrlMap(systemIconModules);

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
