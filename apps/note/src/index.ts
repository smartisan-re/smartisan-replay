import type { AppType } from "@sos/app/types";
import iconUrl from "../../../packages/icons/icons/os_icons/com.smartisanos.notes.png?url";
import packageJson from "../package.json";

export { default as App } from "./App";

export const metadata: AppType.Metadata = {
	id: packageJson.name,
	name: "便签",
	icon: iconUrl,

	windowOptions: {
		theme: "light",
		defaultWidth: 800,
		defaultHeight: 600,
	},
};
