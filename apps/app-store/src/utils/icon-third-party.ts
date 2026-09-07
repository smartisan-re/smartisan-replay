import thirdPartyIconList from "@sos/packages-icons/icons.json";
import { resolveIconUrl } from "./icon-assets";
import { type AppIconInfo, type Icon } from "./icon-shared";

export function getThirdPartyIconItems(): Icon[] {
	return Object.values(thirdPartyIconList as Record<string, AppIconInfo>).map((app) => {
		const iconList: Icon["variants"] = [];

		for (const iconItem of app.icons) {
			if (iconItem.duplicated) continue;

			const variantSrc = resolveIconUrl(iconItem.filename);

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
