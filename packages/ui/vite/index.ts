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
		// Vite prepends aliases returned by later config hooks, so the specific
		// public subpath must be registered after the package-wide alias.
		packageSrcAliasPlugin({
			name: "@sos/ui/primitive:alias",
			packageName: "@sos/ui/primitive",
			srcPath: path.resolve(SRC_PATH, "primitives"),
			entry: "index.ts",
		}),
		androidResource(path.resolve(SRC_PATH, "resources")),
		androidResource(path.resolve(SRC_PATH, "icons/resources")),
		androidResource(path.resolve(SRC_PATH, "icons/resources-os-framework")),
		androidResource(path.resolve(SRC_PATH, "blocks/TabletColumnsLayout/resources-os-framework")),
		androidResource(path.resolve(SRC_PATH, "components/ButtonTabGroup/resources-os-framework")),
		androidResource(path.resolve(SRC_PATH, "components/ListContentItem/resources-os-framework")),
		androidResource(path.resolve(SRC_PATH, "components/ListContentItem/resources")),
		androidResource(path.resolve(SRC_PATH, "components/SearchBar/resources-os-framework")),
		androidResource(path.resolve(SRC_PATH, "components/Popup/resources")),
		androidResource(path.resolve(SRC_PATH, "components/Prompt/resources")),
		androidResource(path.resolve(SRC_PATH, "components/Window/resources")),
		androidResource(path.resolve(SRC_PATH, "components/Window853/resources")),
		androidResource(path.resolve(SRC_PATH, "components/Dialog/resources")),
		androidResource(path.resolve(SRC_PATH, "components/Switch/resources-os-framework")),
		androidResource(path.resolve(SRC_PATH, "components/AlphabetIndex/resources-os-framework")),
		androidResource(path.resolve(SRC_PATH, "components/TitleBar/resources-os-framework")),
		androidResource(path.resolve(SRC_PATH, "components/Menu/resources-os-framework")),
	];
}
