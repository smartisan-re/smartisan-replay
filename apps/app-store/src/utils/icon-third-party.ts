import thirdPartyIconList from "@sos/packages-icons/icons.json";
import { type AppIconInfo, basename, buildScopedUrlMap, type Icon } from "./icon-shared";

// TODO
const thirdPartyIconModules = import.meta.glob<string>(
	[
		"../../../../packages/icons/icons/icons/*.png",
		"../../../../packages/icons/icons/icons_0.6.3/*.png",
		"../../../../packages/icons/icons/icons_0.9.2/*.png",
		"../../../../packages/icons/icons/icons_0.9.9.3/*.png",
		"../../../../packages/icons/icons/icons_t1-1.1.0-2014092818/*.png",
		"../../../../packages/icons/icons/icons_t1-1.3.2-2014123015/*.png",
	],
	{ eager: true, import: "default", query: "?url" },
);

const thirdPartyIconUrlMap = buildScopedUrlMap(thirdPartyIconModules, "icons");

export function getThirdPartyIconItems(): Icon[] {
	return Object.values(thirdPartyIconList as Record<string, AppIconInfo>).map((app) => {
		const iconList: Icon["variants"] = [];

		for (const iconItem of app.icons) {
			if (iconItem.duplicated) continue;

			const variantSrc =
				thirdPartyIconUrlMap.get(iconItem.filename) ??
				thirdPartyIconUrlMap.get(basename(iconItem.filename));

			if (variantSrc) {
				iconList.push({
					src: variantSrc,
					updateAt: iconItem.last_update_time,
				});
			}
		}

		return {
			name: app.name,
			src: iconList[0]!.src,
			variants: iconList.slice(1),
		};
	});
}
