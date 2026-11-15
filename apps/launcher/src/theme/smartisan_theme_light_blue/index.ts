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
 * Source: LauncherSmartisanThemeLightBlue.apk. Its package declares
 * `smartisan_theme_light_blue` / “经典蓝” and complete phone-grid resources.
 * ThemeManager maps its opened-folder backdrop to `wallpaper_preview_1`.
 */
export const lightBlueLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_light_blue",
	displayName: "经典蓝",
	originalPackageName: "com.smartisanos.launcher.theme.lightblue",
	folderSurface: "dark",
	files,
	tokens: {
		// Source: Light Blue `icon_light_shadow=false`; no package blend integer.
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: [19,24,32]→[49,54,62], [0,5,15,27], Cell/Dock [70,76,84].
			backgroundInitialColor: [0.19, 0.24, 0.32],
			backgroundTargetColor: [0.49, 0.54, 0.62],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0, 0.05, 0.15, 0.27],
			modes: completeMaterialUnlockModes([0.7, 0.76, 0.84]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #ffffffff, #4c000000 shadow, radius 1, dx 0, dy 3, bold=1.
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
