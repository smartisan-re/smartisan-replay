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
			name: "@sos/app-icon-gallery:alias",
			packageName: "@sos/app-icon-gallery",
			srcPath: SRC_PATH,
		}),
		packageSrcScssTransform({
			name: "@sos/app-icon-gallery:scss-alias",
			packageName: "@sos/app-icon-gallery",
			srcPath: SRC_PATH,
		}),
		androidResource(path.resolve(SRC_PATH, "resources")),
	];
}

export function scssImportersPresets() {
	return [packageSrcSassImporter({ packageName: "@sos/app-icon-gallery", srcPath: SRC_PATH })];
}
