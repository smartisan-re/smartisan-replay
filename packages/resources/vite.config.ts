import path from "path";
import androidResource from "@workspace-utils/android-resource/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
	plugins: [solid(), androidResource("@")],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "resources"),
		},
	},
});
