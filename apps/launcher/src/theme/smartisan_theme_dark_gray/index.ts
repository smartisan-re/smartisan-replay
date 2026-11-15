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
 * Source: downloaded `com.smartisanos.launcher.theme.darkgray_1.0.apk`.
 * Resources declare `smartisan_theme_dark_gray` / “深灰”; the package owns all
 * four phone mode families. ThemeManager resolves `wallpaper_preview_dark_gray`
 * for the opened-folder backdrop.
 */
export const darkGrayLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_dark_gray",
	displayName: "深灰",
	originalPackageName: "com.smartisanos.launcher.theme.darkgray",
	folderSurface: "dark",
	files,
	tokens: {
		// Source: `icon_light_shadow=false`; missing blend integer uses 0x80/256.
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: package percentage arrays [20,20,22]→white; Cell/Dock white.
			backgroundInitialColor: [0.2, 0.2, 0.22],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.1, 0.1, 0.11, 0.5],
			modes: completeMaterialUnlockModes([1, 1, 1]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #ffe6e6e6, #4c000000, radius 1, dx 0, dy 3, bold=1.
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
