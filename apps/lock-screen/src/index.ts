import type { AppType } from "@sos/app/types";
import iconUrl from "@sos/packages-icons/os_icons/com.smartisanos.launcher.png?url";
import packageJson from "../package.json";

export { default as App } from "@sos/app-lock-screen/App";

export const metadata: AppType.Metadata = {
	id: packageJson.name as `@sos/app-${string}`,
	appKey: packageJson.name.slice(9),
	name: "锁屏",
	icon: iconUrl,
	windowOptions: {
		theme: "light",
		defaultWidth: 360,
		defaultHeight: 360 * (2242 / 1080),
		aspectRatio: 1080 / 2242,
	},
};
