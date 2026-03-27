import path from "path";
import androidResource from "@workspace-utils/android-resource/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
	plugins: [solid(), androidResource("@/apps/System/resources")],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "src"),
		},
	},
	css: {
		preprocessorOptions: {
			scss: {
				loadPaths: ["node_modules"],
			},
		},
		transformer: "lightningcss",
		lightningcss: {
			cssModules: {
				pattern: "[local]_[hash]",
			},
		},
	},
	build: {
		cssMinify: "lightningcss",
	},
});
