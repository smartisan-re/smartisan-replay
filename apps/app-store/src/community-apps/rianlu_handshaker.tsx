import authorPhotoUrl from "./rianlu.jpeg?url";
import iconUrl from "./rianlu_handshaker.png?url";
import type { CommunityAppsMetadata } from "./types.ts";

export const rianlu_handshaker: CommunityAppsMetadata = {
	id: "rianlu_handshaker",
	name: "HandShaker by rianlu",
	author: "rianlu",
	authorUrl: "https://github.com/rianlu",
	url: "https://github.com/rianlu/handshaker-android-maintained",
	icon: iconUrl,
	authorPhoto: authorPhotoUrl,
	brief: "基于 Smartisan 公开版修改的 HandShaker，适配现代 Android 系统。",
	description: (
		<>
			基于 Smartisan 公开版修改的 HandShaker，适配现代 Android 系统。作者还维护了配套的 HandShaker
			MacOS 和 Windows 客户端，见{" "}
			<a href="https://github.com/rianlu?tab=repositories&q=handshaker">
				https://github.com/rianlu?tab=repositories&q=handshaker
			</a>
		</>
	),
};
