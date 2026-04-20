import path from "path";
import {
	vitePresets as appNotePresets,
	scssPresets as appNoteScssPresets,
} from "@workspace-apps/note/vite";
import androidResource from "@workspace-packages/android-resource/vite";
import packageUiPresets from "@workspace-packages/ui/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig({
	plugins: [
		solid(),
		androidResource("@/apps/System/components/Dock/resources"),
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
