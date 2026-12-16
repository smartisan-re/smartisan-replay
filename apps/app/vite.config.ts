import path from "path";
import {
	vitePresets as appTntPresets,
	scssImportersPresets as appTntScssImportersPresets,
} from "@sos/app-tnt/vite";
import packageUiPresets from "@sos/ui/vite";
import androidResource from "@sos/utils-resource/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import { assetLogLogger, assetLogPresets } from "./vite";
import { bootScreenPlugin } from "./vite/boot-screen";
import { htmlMetadataPlugin } from "./vite/html-metadata";

export default defineConfig({
	envDir: path.resolve(__dirname, "../.."),
	customLogger: assetLogLogger,
	plugins: [
		solid(),
		androidResource("@sos/app/resources"),
		androidResource("@sos/app/resources-framework"),
		packageUiPresets(),
		appTntPresets(),
		...assetLogPresets(),
		htmlMetadataPlugin(),
		bootScreenPlugin(),
	],
	resolve: {
		alias: {
			"@sos/app": path.resolve(__dirname, "src"),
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
			const source = filePath.replaceAll("\\", "/");
			if (
				source.includes("/resources/") ||
				source.includes("/resources-framework/") ||
				source.includes("/resources-os-framework/") ||
				source.includes("/resources-land/") ||
				source.includes("/resources853/")
			) {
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
						{ marker: "../launcher/src/theme/", outDir: "assets/app-launcher" },
						{ marker: "/resources/", outDir: "assets/resources" },
						{ marker: "/android-resource/fonts/", outDir: "assets/fonts" },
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
