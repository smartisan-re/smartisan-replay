import type { App as AppType } from "@sos/app/types";
import iconUrl from "../../../packages/icons/icons/os_icons/com.smartisanos.appstore.png?url";

export { default as App } from "./App";

export const metadata: AppType.Metadata = {
	name: "应用商店",
	icon: iconUrl,
};
