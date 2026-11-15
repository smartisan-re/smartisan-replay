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
 * Source: LauncherSmartisanThemeRaven.apk. Its package declares
 * `smartisan_theme_raven` / “鸦青” and complete phone-grid resources.
 * ThemeManager maps its opened-folder backdrop to `wallpaper_preview_raven`.
 */
export const ravenLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_raven",
	displayName: "鸦青",
	originalPackageName: "com.smartisanos.launcher.theme.raven",
	folderSurface: "dark",
	files,
	tokens: {
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: [20,20,22]→white, [10,10,11,50], explicit/fallback Cell/Dock white.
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
