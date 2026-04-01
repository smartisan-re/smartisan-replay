import path from "path";
import androidResource from "@workspace-packages/android-resource/vite";
import { defineConfig } from "vite";

export default defineConfig({
	plugins: [androidResource("@")],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "resources"),
		},
	},
});
