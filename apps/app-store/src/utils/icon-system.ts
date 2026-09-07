import systemIconList from "@sos/packages-icons/os_icons.json";
import { resolveIconUrl } from "./icon-assets";
import { type AppIconInfo, basename, type Icon } from "./icon-shared";

export function getSystemIconItems(): Icon[] {
	return Object.values(systemIconList as Record<string, AppIconInfo>).map((info) => {
		const iconList: Icon["variants"] = [];

		info.icons.forEach((iconItem) => {
			const variantSrc = resolveIconUrl(`os_icons/${basename(iconItem.filename)}`);

			if (variantSrc) {
				iconList.push({
					src: variantSrc,
					comment: iconItem.comment,
					from: iconItem.from,
					updateAt: iconItem.last_update_time,
				});
			}
		});

		return {
			name: info.name,
			src: iconList[0]!.src,
			variants: iconList.slice(1),
		};
	});
}
