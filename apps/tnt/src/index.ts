import type { AppType } from "@sos/app/types";
import packageJson from "../package.json";

export { default as App } from "./App";

export const metadata: Omit<AppType.Metadata, "windowOptions"> = {
	id: packageJson.name,
	name: "TNT",
	icon: "",
};
