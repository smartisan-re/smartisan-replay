import path from "path";
import androidResource from "@sos/utils-resource/vite";
import {
	packageSrcAliasPlugin,
	packageSrcSassImporter,
	packageSrcScssTransform,
} from "@sos/utils/vite";
import type { Plugin } from "vite";

const SRC_PATH = path.resolve(import.meta.dirname, "../src");

export function vitePresets(): Plugin[] {
	return [
		packageSrcAliasPlugin({
			name: "@sos/app-calculator:alias",
			packageName: "@sos/app-calculator",
			srcPath: SRC_PATH,
			entry: "index.ts",
		}),
		packageSrcScssTransform({
			name: "@sos/app-calculator:scss-alias",
			packageName: "@sos/app-calculator",
			srcPath: SRC_PATH,
		}),
		androidResource(path.resolve(SRC_PATH, "resources")),
		androidResource(path.resolve(SRC_PATH, "resources-land")),
	];
}

export function scssImportersPresets() {
	return [packageSrcSassImporter({ packageName: "@sos/app-calculator", srcPath: SRC_PATH })];
}
