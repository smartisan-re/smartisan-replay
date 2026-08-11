import path from "path";
import androidResource from "@sos/utils-resource/vite";
import {
	packageSrcAliasPlugin,
	packageSrcSassImporter,
	packageSrcScssTransform,
} from "@sos/utils/vite";
import type { Plugin } from "vite";
import { replayWebpageAssetsPlugin } from "./replay-webpage-assets.ts";

const SRC_PATH = path.resolve(import.meta.dirname, "../src");

export function vitePresets(): Plugin[] {
	return [
		replayWebpageAssetsPlugin(),
		packageSrcAliasPlugin({
			name: "@sos/app-browser:alias",
			packageName: "@sos/app-browser",
			srcPath: SRC_PATH,
			entry: "index.ts",
		}),
		packageSrcScssTransform({
			name: "@sos/app-browser:scss-alias",
			packageName: "@sos/app-browser",
			srcPath: SRC_PATH,
		}),
		androidResource(path.resolve(SRC_PATH, "resources")),
	];
}

export function scssImportersPresets() {
	return [packageSrcSassImporter({ packageName: "@sos/app-browser", srcPath: SRC_PATH })];
}
