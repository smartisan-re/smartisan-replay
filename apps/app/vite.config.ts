import path from "path";
import {
	vitePresets as appNotePresets,
	scssPresets as appNoteScssPresets,
} from "@sos/app-note/vite";
import packageUiPresets from "@sos/ui/vite";
import androidResource from "@sos/utils-resource/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
	plugins: [
		solid(),
		androidResource("@/components/WindowManager/resources"),
		packageUiPresets(),
		appNotePresets(),
	],
	resolve: {
		alias: {
			"@": path.resolve(__dirname, "src"),
		},
	},
	css: {
		preprocessorOptions: {
			scss: {
				loadPaths: ["node_modules"],
				...appNoteScssPresets(),
			},
		},
	},
});
