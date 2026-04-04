import path from "path";
import androidResource from "@workspace-packages/android-resource/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
	plugins: [solid(), androidResource("@/resources")],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "src"),
		},
	},
});
