import iconUrl from "./smartisan_replay.png?url";
import socialPreviewUrl from "./smartisan_replay/social-preview.jpg?url";
import type { CommunityAppsMetadata } from "./types.ts";

export const smartisan_replay: CommunityAppsMetadata = {
	id: "smartisan-replay",
	name: "Smartisan Replay",
	author: "Smartisan Re",
	authorUrl: "https://github.com/smartisan-re",
	url: "https://github.com/smartisan-re/smartisan-replay",
	icon: iconUrl,
	images: [{ src: socialPreviewUrl, width: 1200, height: 630 }],
	brief: "在浏览器中重现 TNT 操作系统。",
	description: "锤子手机 TNT 操作系统的网页版复刻，也是一系列锤子科技归档计划的入口。",
};
