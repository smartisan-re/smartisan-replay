import systemIconList from "@sos/packages-icons/os_icons.json";
import { resolveIconUrl } from "./icon-assets";
import { type AppIconInfo, basename, type Icon } from "./icon-shared";

export function getSystemIconItems(): Icon[] {
	return Object.entries(systemIconList as Record<string, AppIconInfo>).map(([id, info]) => {
		const [primary, ...otherIcons] = info.icons;
		const path = `os_icons/${basename(primary!.filename)}`;
		const variants: Icon["variants"] = [];

		for (const iconItem of otherIcons) {
			const variantSrc = resolveIconUrl(`os_icons/${basename(iconItem.filename)}`);

			if (variantSrc) {
				variants.push({
					src: variantSrc,
					comment: iconItem.comment,
					from: iconItem.from,
					updateAt: iconItem.last_update_time,
				});
			}
		}

		return {
			id,
			name: info.name,
			path,
			src: resolveIconUrl(path)!,
			variants,
		};
	});
}
