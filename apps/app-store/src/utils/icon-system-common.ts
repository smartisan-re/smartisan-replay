import systemCommonIconList from "@sos/packages-icons/os_common_icon.json";
import { resolveIconUrl } from "./icon-assets";
import { basename } from "./icon-shared";

interface CommonIconInfo {
	name: Record<string, string>;
	logo: string[];
}

export function getSystemCommonIconItems() {
	return Object.entries(systemCommonIconList as Record<string, CommonIconInfo>).map(
		([id, group]) => {
			const name = group.name?.zh_CN ?? group.name?.en_US ?? id;

			const icons: { src: string }[] = [];

			group.logo.forEach((url) => {
				const iconSrc = resolveIconUrl(`os_common_icon/${basename(url)}`);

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
