import systemIconList from "@sos/packages-icons/os_icons.json";
import { type AppIconInfo, basename, buildFlatUrlMap, type Icon } from "./icon-shared";

// TODO
const systemIconModules = import.meta.glob<string>(
	"../../../../packages/icons/icons/os_icons/*.png",
	{
		eager: true,
		import: "default",
		query: "?url",
	},
);

const systemIconUrlMap = buildFlatUrlMap(systemIconModules);

export function getSystemIconItems(): Icon[] {
	return Object.values(systemIconList as Record<string, AppIconInfo>).map((info) => {
		const iconList: Icon["variants"] = [];

		info.icons.forEach((iconItem) => {
			const variantSrc = systemIconUrlMap.get(basename(iconItem.filename));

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
