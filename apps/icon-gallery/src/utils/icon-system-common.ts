import systemCommonIconList from "@sos/icons/os_common_icon.json";
import {
	basename,
	buildFlatUrlMap,
	type CommonIconInfo,
	type DisplayItem,
	type IconVersion,
} from "./icon-shared";

const systemCommonIconModules = import.meta.glob<string>(
	"../../../icons/icons/os_common_icon/*.png",
	{ eager: true, import: "default", query: "?url" },
);

const systemCommonIconUrlMap = buildFlatUrlMap(systemCommonIconModules);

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
