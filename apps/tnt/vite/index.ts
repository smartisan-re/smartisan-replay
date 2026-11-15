import path from "path";
import {
	vitePresets as appIconGalleryPresets,
	scssImportersPresets as appIconGalleryImportersPresets,
} from "@sos/app-app-store/vite";
import {
	vitePresets as appBrowserPresets,
	scssImportersPresets as appBrowserImportersPresets,
} from "@sos/app-browser/vite";
import {
	vitePresets as appCalculatorPresets,
	scssImportersPresets as appCalculatorImportersPresets,
} from "@sos/app-calculator/vite";
import {
	vitePresets as appClockPresets,
	scssImportersPresets as appClockImportersPresets,
} from "@sos/app-clock/vite";
import {
	vitePresets as appCompassPresets,
	scssImportersPresets as appCompassImportersPresets,
} from "@sos/app-compass/vite";
import {
	vitePresets as appLauncherPresets,
	scssImportersPresets as appLauncherScssImportersPresets,
} from "@sos/app-launcher/vite";
import {
	vitePresets as appLockScreenPresets,
	scssImportersPresets as appLockScreenImportersPresets,
} from "@sos/app-lock-screen/vite";
import {
	vitePresets as appNotePresets,
	scssImportersPresets as appNoteImportersPresets,
} from "@sos/app-note/vite";
import {
	vitePresets as appPhonePresets,
	scssImportersPresets as appPhoneImportersPresets,
} from "@sos/app-phone/vite";
import {
	vitePresets as appSecurityPresets,
	scssImportersPresets as appSecurityImportersPresets,
} from "@sos/app-security/vite";
import {
	vitePresets as appSettingsPresets,
	scssImportersPresets as appSettingsImportersPresets,
} from "@sos/app-settings/vite";
import {
	vitePresets as appWeatherPresets,
	scssImportersPresets as appWeatherImportersPresets,
} from "@sos/app-weather/vite";
import {
	vitePresets as appWhiteBoardPresets,
	scssImportersPresets as appWhiteBoardImportersPresets,
} from "@sos/app-white-board/vite";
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
		...appCompassPresets(),
		...appPhonePresets(),
		...appBrowserPresets(),
		...appSecurityPresets(),
		...appCalculatorPresets(),
		...appWhiteBoardPresets(),
		...appWeatherPresets(),
		...appClockPresets(),
		...appLauncherPresets(),
		...appLockScreenPresets(),

		packageSrcAliasPlugin({
			name: "@sos/app-tnt:alias",
			packageName: "@sos/app-tnt",
			srcPath: SRC_PATH,
			entry: "index.ts",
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
		...appCompassImportersPresets(),
		...appPhoneImportersPresets(),
		...appBrowserImportersPresets(),
		...appSecurityImportersPresets(),
		...appCalculatorImportersPresets(),
		...appWhiteBoardImportersPresets(),
		...appWeatherImportersPresets(),
		...appClockImportersPresets(),
		...appLauncherScssImportersPresets(),
		...appLockScreenImportersPresets(),

		packageSrcSassImporter({ packageName: "@sos/app-tnt", srcPath: SRC_PATH }),
	];
}
