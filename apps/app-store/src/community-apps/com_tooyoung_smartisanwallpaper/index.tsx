import type { CommunityAppsMetadata } from "../types.ts";
import image1Url from "./1.jpg?url";
import image2Url from "./2.jpg?url";
import image3Url from "./3.jpg?url";
import image4Url from "./4.jpg?url";
import iconUrl from "./icon.png?url";

export const com_tooyoung_smartisanwallpaper: CommunityAppsMetadata = {
	id: "com.tooyoung.smartisanwallpaper",
	name: "锤子壁纸 by Too_young",
	author: "Too_young",
	authorUrl: "https://too-young.lanzoux.com/b0vwvv7c",
	url: "https://too-young.lanzoux.com/b0vwvv7c",
	icon: iconUrl,
	images: [
		{ src: image1Url, width: 540, height: 1170 },
		{ src: image2Url, width: 540, height: 1170 },
		{ src: image3Url, width: 540, height: 1170 },
		{ src: image4Url, width: 540, height: 1170 },
	],
	brief: "来自 Smartisan 数据源的第三方壁纸软件。",
	description: "来自 Smartisan 数据源的第三方壁纸软件。",
};
