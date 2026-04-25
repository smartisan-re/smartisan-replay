import path from "path";
import androidResource from "@sos/utils-resource/vite";
import { srcAliasPlugin, srcAliasSassImporter } from "@sos/utils/vite";
import type { Plugin } from "vite";

const SRC_PATH = path.resolve(import.meta.dirname, "../src");

export function vitePresets(): Plugin[] {
	return [
		srcAliasPlugin({ name: "@sos/app-note:alias", srcPath: SRC_PATH }),
		androidResource(path.resolve(SRC_PATH, "resources")),
	];
}

export function scssPresets() {
	return {
		importers: [srcAliasSassImporter({ srcPath: SRC_PATH })],
	};
}
