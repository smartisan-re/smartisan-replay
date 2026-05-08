import systemCommonIconList from "@sos/packages-icons/os_common_icon.json";
import { basename, buildFlatUrlMap } from "./icon-shared";

interface CommonIconInfo {
	name: Record<string, string>;
	logo: string[];
}

// TODO
const systemCommonIconModules = import.meta.glob<string>(
	"../../../../packages/icons/icons/os_common_icon/*.png",
	{ eager: true, import: "default", query: "?url" },
);

const systemCommonIconUrlMap = buildFlatUrlMap(systemCommonIconModules);

export function getSystemCommonIconItems() {
	return Object.entries(systemCommonIconList as Record<string, CommonIconInfo>).map(
		([id, group]) => {
			const name = group.name?.zh_CN ?? group.name?.en_US ?? id;

			const icons: { src: string }[] = [];

			group.logo.forEach((url) => {
				const iconSrc = systemCommonIconUrlMap.get(basename(url));

				if (iconSrc) {
					icons.push({
						src: iconSrc,
					});
				}
			});

			return {
				id,
				name,
				icons,
			};
		},
	);
}
