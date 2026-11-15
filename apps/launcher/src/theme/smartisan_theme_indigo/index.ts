import { originalThemeIconPresentation, type LauncherTheme } from "../contract";
import {
	completeMaterialUnlockModes,
	createCompleteMaterialTheme,
	defaultMaterialPageMotionTokens,
	sharedFolderChildLabelStyle,
} from "../shared";

const files = import.meta.glob<string>("./assets/**/*.{jpg,png}", {
	eager: true,
	query: "?url",
	import: "default",
});

/**
 * Source: downloaded `com.smartisanos.launcher.theme.indigo_1.0.apk`.
 * Resources declare `smartisan_theme_indigo` / “靛蓝” and complete all
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_indigo` for the
 * opened folder.
 */
export const indigoLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_indigo",
	displayName: "靛蓝",
	originalPackageName: "com.smartisanos.launcher.theme.indigo",
	folderSurface: "dark",
	files,
	tokens: {
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: package percentage arrays [20,20,22]→white, [10,10,11,50], white Cell/Dock.
			backgroundInitialColor: [0.2, 0.2, 0.22],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.1, 0.1, 0.11, 0.5],
			modes: completeMaterialUnlockModes([1, 1, 1]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #ffe6e6e6, #4c000000 shadow, radius 1, dx 0, dy 3, bold=1.
			fill: 0xe6e6e6,
			fontWeight: "700",
			shadow: { alpha: 0x4c / 0xff, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xe6e6e6,
			fontWeight: "400",
			shadow: { alpha: 0x4c / 0xff, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
