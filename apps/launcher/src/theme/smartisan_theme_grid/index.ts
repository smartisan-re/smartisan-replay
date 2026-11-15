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
 * Source: downloaded Grid theme APK
 * `com.smartisanos.launcher.theme.grid_5.1.1-eng.wangdong.20180601.143623.apk`.
 * It declares `smartisan_theme_grid` / “格子”, complete phone-grid resources,
 * and ThemeManager maps its folder backdrop to `wallpaper_preview_grid`.
 */
export const gridLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_grid",
	displayName: "格子",
	originalPackageName: "com.smartisanos.launcher.theme.grid",
	folderSurface: "light",
	files,
	tokens: {
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: black→white, [0,0,0,38], explicit and fallback Cell/Dock white.
			backgroundInitialColor: [0, 0, 0],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0, 0, 0, 0.38],
			modes: completeMaterialUnlockModes([1, 1, 1]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #66000000, transparent shadow, radius 1, dx 0, dy 3, bold=1.
			fill: 0x000000,
			alpha: 0x66 / 0xff,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0x000000,
			alpha: 0x66 / 0xff,
			fontWeight: "400",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
