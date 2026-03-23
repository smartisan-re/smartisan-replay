import path from "path";
import { androidResource } from "@workspace-clis/vite-plugin-android-resource";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
	plugins: [solid(), androidResource(["@/apps/System/resources`"])],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "src"),
		},
	},
});
