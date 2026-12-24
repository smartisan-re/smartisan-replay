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
 * Source: downloaded `com.smartisanos.launcher.theme.lightgold_6.0.1.apk`.
 * Resources declare `smartisan_theme_light_gold` / “浅金” and complete all
 * phone grids. ThemeManager selects Wallpapers `wallpaper_light_gold` for the
 * opened folder.
 */
export const lightGoldLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_light_gold",
	displayName: "浅金",
	originalPackageName: "com.smartisanos.launcher.theme.lightgold",
	folderSurface: "light",
	files,
	tokens: {
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package percentage arrays [16,14,10]→white and [96,92,89].
			backgroundInitialColor: [0.16, 0.14, 0.1],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.08, 0.06, 0, 0.18],
			modes: completeMaterialUnlockModes([0.96, 0.92, 0.89]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: opaque white, transparent shadow, radius 1, dx 0, dy 3, bold=1.
			fill: 0xffffff,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xffffff,
			fontWeight: "400",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
