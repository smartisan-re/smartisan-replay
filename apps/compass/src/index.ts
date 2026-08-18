import type { AppType } from "@sos/app/types";
import iconUrl from "../../../packages/icons/icons/os_icons/com.smartisanos.compass.png?url";
import packageJson from "../package.json";

export { default as App } from "./App";

export const metadata: AppType.Metadata = {
	id: packageJson.name as `@sos/app-${string}`,
	appKey: packageJson.name.slice(9),
	name: "指南针",
	icon: iconUrl,

	windowOptions: {
		theme: "light",
		defaultWidth: 440,
		defaultHeight: 440 * (2016 / 1080),
		aspectRatio: 1080 / 2016,
	},
};
