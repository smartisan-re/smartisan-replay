import iconUrl from "./smartisan_replay.png?url";
import allIconsUrl from "./smartisan_replay_ios_jailbreak/all-icons.jpg?url";
import alternativeIconsUrl from "./smartisan_replay_ios_jailbreak/alternative-icons.jpg?url";
import homeUrl from "./smartisan_replay_ios_jailbreak/home.jpg?url";
import lockScreenStyleUrl from "./smartisan_replay_ios_jailbreak/lock-screen-style.jpg?url";
import lockScreenUrl from "./smartisan_replay_ios_jailbreak/lock-screen.jpg?url";
import type { CommunityAppsMetadata } from "./types.ts";

export const smartisan_replay_ios_jailbreak: CommunityAppsMetadata = {
	id: "smartisan-replay-ios-jailbreak",
	name: "iOS 越狱主题",
	author: "Smartisan Re",
	authorUrl: "https://github.com/smartisan-re",
	url: "https://github.com/smartisan-re/smartisan-replay-ios-jailbreak",
	icon: iconUrl,
	images: [
		{ src: lockScreenUrl, width: 750, height: 1624 },
		{ src: homeUrl, width: 750, height: 1624 },
		{ src: alternativeIconsUrl, width: 750, height: 1624 },
		{ src: allIconsUrl, width: 750, height: 1624 },
		{ src: lockScreenStyleUrl, width: 750, height: 1624 },
	],
	brief: "包含图标主题和锁屏样式。",
	description: "为越狱的 iOS 设备提供 Smartisan 图标主题和锁屏样式。图标主题需额外安装 SnowBoard。",
};
