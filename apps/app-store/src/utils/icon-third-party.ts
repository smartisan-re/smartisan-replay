import { thirdPartyIcons } from "@sos/packages-icons/third-party";
import { resolveIconUrl } from "./icon-assets";
import type { Icon } from "./icon-shared";

export function getThirdPartyIconItems(): Icon[] {
	return thirdPartyIcons.map((app) => {
		const [primary, ...otherIcons] = app.icons;
		const path = primary!.filename;
		const variants: Icon["variants"] = [];

		for (const iconItem of otherIcons) {
			const variantSrc = resolveIconUrl(iconItem.filename);

			if (variantSrc) {
				variants.push({
					src: variantSrc,
					updateAt: iconItem.last_update_time,
				});
			}
		}

		return {
			id: app.id,
			name: app.name,
			path,
			src: resolveIconUrl(path)!,
			variants,
		};
	});
}
