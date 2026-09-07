import path from "path";
import androidResource from "@sos/utils-resource/vite";
import {
	packageSrcAliasPlugin,
	packageSrcSassImporter,
	packageSrcScssTransform,
} from "@sos/utils/vite";
import type { Plugin } from "vite";
import { iconAssetSourcePlugin } from "./icon-assets.ts";

const SRC_PATH = path.resolve(import.meta.dirname, "../src");

export function vitePresets(): Plugin[] {
	return [
		iconAssetSourcePlugin(),
		packageSrcAliasPlugin({
			name: "@sos/app-app-store:alias",
			packageName: "@sos/app-app-store",
			srcPath: SRC_PATH,
			entry: "index.ts",
		}),
		packageSrcScssTransform({
			name: "@sos/app-app-store:scss-alias",
			packageName: "@sos/app-app-store",
			srcPath: SRC_PATH,
		}),
		androidResource(path.resolve(SRC_PATH, "resources")),
	];
}

export function scssImportersPresets() {
	return [packageSrcSassImporter({ packageName: "@sos/app-app-store", srcPath: SRC_PATH })];
}
