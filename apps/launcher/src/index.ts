import type { AppType } from "@sos/app/types";
import iconUrl from "../../../packages/icons/icons/os_icons/com.smartisanos.launcher.png?url";
import packageJson from "../package.json";

export { default as App } from "./App";
export type { LauncherApp, LauncherFolder, LauncherItem, LauncherTargetAppId } from "./domain/apps";

export const metadata: AppType.Metadata = {
	id: packageJson.name as `@sos/app-${string}`,
	appKey: packageJson.name.slice(9),
	name: "桌面",
	icon: iconUrl,

	windowOptions: {
		theme: "dark",
		// Temporary outer-frame compensation for TNT's fixed title bar and content insets.
		// The height stays close to Compass; the remaining 366×793 content area is 9:19.5.
		defaultWidth: 371,
		defaultHeight: 825,
		aspectRatio: 371 / 825,
	},
};
