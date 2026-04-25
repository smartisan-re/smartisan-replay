import path from "path";
import androidResource from "@sos/utils-resource/vite";
import { srcAliasPlugin } from "@sos/utils/vite";
import type { Plugin } from "vite";

const SRC_PATH = path.resolve(import.meta.dirname, "../src");

export default function vitePresets(): Plugin[] {
	return [
		srcAliasPlugin({ name: "@sos/ui:alias", srcPath: SRC_PATH }),
		androidResource(path.resolve(SRC_PATH, "resources")),
	];
}
