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
 * Source: LauncherSmartisanThemeBamboo.apk. Its package declares
 * `smartisan_theme_bamboo` / “竹青” and complete phone-grid resources.
 * ThemeManager maps its opened-folder backdrop to `wallpaper_preview_bamboo`.
 */
export const bambooLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_bamboo",
	displayName: "竹青",
	originalPackageName: "com.smartisanos.launcher.theme.bamboo",
	folderSurface: "light",
	files,
	tokens: {
		// Source: `icon_light_shadow=true`, `icon_blend_color=0x9b`.
		icon: originalThemeIconPresentation("light", "archive-default", 0x9b),
		unlock: {
			// Source: [6,22,25]→white, [0,14,16,32], Cell/Dock [78,86,86].
			backgroundInitialColor: [0.06, 0.22, 0.25],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0, 0.14, 0.16, 0.32],
			modes: completeMaterialUnlockModes([0.78, 0.86, 0.86]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #ccffffff, #10000000 shadow, radius 1, dx 0, dy 2, bold=1.
			fill: 0xffffff,
			alpha: 0xcc / 0xff,
			fontWeight: "700",
			shadow: { alpha: 0x10 / 0xff, blur: 1, color: 0x000000, dx: 0, dy: 2 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xffffff,
			alpha: 0xcc / 0xff,
			fontWeight: "400",
			shadow: { alpha: 0x10 / 0xff, blur: 1, color: 0x000000, dx: 0, dy: 2 },
		},
	},
});
