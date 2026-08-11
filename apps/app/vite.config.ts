import path from "path";
import {
	vitePresets as appTntPresets,
	scssImportersPresets as appTntScssImportersPresets,
} from "@sos/app-tnt/vite";
import packageUiPresets from "@sos/ui/vite";
import androidResource from "@sos/utils-resource/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import { iconAssetLogLogger, iconAssetLogPresets } from "./vite";

export default defineConfig({
	envDir: path.resolve(__dirname, "../.."),
	customLogger: iconAssetLogLogger,
	plugins: [
		solid(),
		androidResource("@/components/WindowManager/resources"),
		packageUiPresets(),
		appTntPresets(),
		...iconAssetLogPresets(),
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
				importers: [...appTntScssImportersPresets()],
			},
		},
	},
	build: {
		assetsInlineLimit: (filePath, content) => {
			if (filePath.replace(/\\/g, "/").includes("/resources/")) {
				return content.byteLength <= 1024 * 80;
			}
			return undefined;
		},
		rollupOptions: {
			output: {
				assetFileNames: (assetInfo) => {
					const sources = assetInfo.originalFileNames.map((src) => src.replace(/\\/g, "/"));
					const rules: Array<{ marker: string; outDir: string }> = [
						{ marker: "packages/icons/icons/", outDir: "assets/icons" },
						{ marker: "/resources/", outDir: "assets/resources" },
						{ marker: "assets/fonts/", outDir: "assets/fonts" },
					];
					for (const { marker, outDir } of rules) {
						if (sources.some((src) => src.includes(marker))) {
							return `${outDir}/[name]-[hash][extname]`;
						}
					}
					return "assets/[name]-[hash][extname]";
				},
			},
		},
	},
});
