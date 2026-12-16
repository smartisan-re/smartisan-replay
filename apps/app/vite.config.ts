import path from "path";
import {
	vitePresets as appTntPresets,
	scssImportersPresets as appTntScssImportersPresets,
} from "@sos/app-tnt/vite";
import packageUiPresets from "@sos/ui/vite";
import androidResource from "@sos/utils-resource/vite";
import legacy from "@vitejs/plugin-legacy";
import postcssPresetEnv from "postcss-preset-env";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";
import { assetLogLogger, assetLogPresets } from "./vite";
import { htmlMetadataPlugin } from "./vite/html-metadata";
import { lazyAppPlugin } from "./vite/lazy-app";
import { resolutionRangePlugin } from "./vite/postcss-resolution-range";
import { scrollbarPlugin } from "./vite/postcss-scrollbar";
import { startupPlugin } from "./vite/startup";

export default defineConfig({
	envDir: path.resolve(__dirname, "../.."),
	customLogger: assetLogLogger,
	plugins: [
		solid(),
		androidResource("@sos/app/resources"),
		androidResource("@sos/app/resources-framework"),
		packageUiPresets(),
		appTntPresets(),
		lazyAppPlugin(),
		...assetLogPresets(),
		htmlMetadataPlugin(),
		startupPlugin(),
		legacy({
			renderLegacyChunks: false,
			modernTargets: [
				"Chrome >= 88",
				"Edge >= 88",
				"Firefox >= 84",
				"Safari >= 14.1",
				"iOS >= 14.5",
			],
			modernPolyfills: ["es.array.at"],
		}),
	],
	resolve: {
		alias: {
			"@sos/app": path.resolve(__dirname, "src"),
		},
	},
	css: {
		postcss: {
			plugins: [
				resolutionRangePlugin,
				scrollbarPlugin,
				postcssPresetEnv({
					stage: false,
					features: {},
					// Use the size container query baseline for styles from every workspace package.
					browsers: ["Chrome >= 105", "Edge >= 105", "Firefox >= 110", "Safari >= 16", "iOS >= 16"],
					autoprefixer: { remove: false },
				}),
			],
		},
		preprocessorOptions: {
			scss: {
				loadPaths: ["node_modules"],
				importers: [...appTntScssImportersPresets()],
			},
		},
	},
	build: {
		// CSS compatibility is handled explicitly through PostCSS.
		cssTarget: false,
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
