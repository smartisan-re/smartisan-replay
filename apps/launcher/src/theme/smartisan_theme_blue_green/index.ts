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
 * Source: downloaded `com.smartisanos.launcher.theme.bluegreen_1.0.apk`.
 * Resources declare `smartisan_theme_blue_green` / “蓝绿” and complete all
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_blue_green` for the
 * opened folder.
 */
export const blueGreenLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_blue_green",
	displayName: "蓝绿",
	originalPackageName: "com.smartisanos.launcher.theme.bluegreen",
	folderSurface: "dark",
	files,
	tokens: {
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: package percentage arrays [19,24,32]→[49,54,62], [0,5,15,27], [70,76,84].
			backgroundInitialColor: [0.19, 0.24, 0.32],
			backgroundTargetColor: [0.49, 0.54, 0.62],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0, 0.05, 0.15, 0.27],
			modes: completeMaterialUnlockModes([0.7, 0.76, 0.84]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: opaque white, #4c000000 shadow, radius 1, dx 0, dy 3, bold=1.
			fill: 0xffffff,
			fontWeight: "700",
			shadow: { alpha: 0x4c / 0xff, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xffffff,
			fontWeight: "400",
			shadow: { alpha: 0x4c / 0xff, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
