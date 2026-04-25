import path from "path";
import {
	vitePresets as appNotePresets,
	scssPresets as appNoteScssPresets,
} from "@sos/app-note/vite";
import { vitePresets as appTntPresets } from "@sos/app-tnt/vite";
import packageUiPresets from "@sos/ui/vite";
import androidResource from "@sos/utils-resource/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
	plugins: [
		solid(),
		androidResource("@/components/WindowManager/resources"),
		packageUiPresets(),
		appTntPresets(),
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
