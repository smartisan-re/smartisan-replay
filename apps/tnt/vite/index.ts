import path from "path";
import {
	vitePresets as appIconGalleryPresets,
	scssImportersPresets as appIconGalleryImportersPresets,
} from "@sos/app-icon-gallery/vite";
import {
	vitePresets as appNotePresets,
	scssImportersPresets as appNoteImportersPresets,
} from "@sos/app-note/vite";
import {
	vitePresets as appSettingsPresets,
	scssImportersPresets as appSettingsImportersPresets,
} from "@sos/app-settings/vite";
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
		...appNotePresets(),
		...appSettingsPresets(),
		...appIconGalleryPresets(),

		packageSrcAliasPlugin({
			name: "@sos/app-tnt:alias",
			packageName: "@sos/app-tnt",
			srcPath: SRC_PATH,
		}),
		packageSrcScssTransform({
			name: "@sos/app-tnt:scss-alias",
			packageName: "@sos/app-tnt",
			srcPath: SRC_PATH,
		}),
		androidResource(path.resolve(SRC_PATH, "resources")),
	];
}

export function scssImportersPresets() {
	return [
		...appNoteImportersPresets(),
		...appSettingsImportersPresets(),
		...appIconGalleryImportersPresets(),

		packageSrcSassImporter({ packageName: "@sos/app-tnt", srcPath: SRC_PATH }),
	];
}
