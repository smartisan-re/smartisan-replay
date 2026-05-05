import path from "path";
import androidResource from "@sos/utils-resource/vite";
import { packageSrcAliasPlugin } from "@sos/utils/vite";
import type { Plugin } from "vite";

const SRC_PATH = path.resolve(import.meta.dirname, "../src");

export default function vitePresets(): Plugin[] {
	return [
		packageSrcAliasPlugin({
			name: "@sos/ui:alias",
			packageName: "@sos/ui",
			srcPath: SRC_PATH,
			entry: "index.ts",
		}),
		androidResource(path.resolve(SRC_PATH, "resources")),
	];
}
