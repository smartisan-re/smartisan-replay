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
			name: "@sos/app-lock-screen:alias",
			packageName: "@sos/app-lock-screen",
			srcPath: SRC_PATH,
			entry: "index.ts",
		}),
		packageSrcScssTransform({
			name: "@sos/app-lock-screen:scss-alias",
			packageName: "@sos/app-lock-screen",
			srcPath: SRC_PATH,
		}),
		androidResource(path.resolve(SRC_PATH, "resources")),
		androidResource(path.resolve(SRC_PATH, "resources-framework")),
		androidResource(path.resolve(SRC_PATH, "resources-os-framework")),
	];
}

export function scssImportersPresets() {
	return [packageSrcSassImporter({ packageName: "@sos/app-lock-screen", srcPath: SRC_PATH })];
}
