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
 * Source: downloaded `com.smartisanos.launcher.theme.darkwood_1.0.apk`.
 * Resources declare `smartisan_theme_dark_wood` / “胡桃木” and complete all
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_dark_wood` for the
 * opened folder.
 */
export const darkWoodLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_dark_wood",
	displayName: "胡桃木",
	originalPackageName: "com.smartisanos.launcher.theme.darkwood",
	folderSurface: "dark",
	files,
	tokens: {
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: [20,16,12]→white, [16,8,0,50], Cell [71,65,57], Dock [58,53,46].
			backgroundInitialColor: [0.2, 0.16, 0.12],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.16, 0.08, 0, 0.5],
			modes: completeMaterialUnlockModes([0.71, 0.65, 0.57], [0.58, 0.53, 0.46]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #fff8f2ee, #26000000 shadow, radius 4, dx 0, dy 3, bold=1.
			fill: 0xf8f2ee,
			fontWeight: "700",
			shadow: { alpha: 0x26 / 0xff, blur: 4, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xf8f2ee,
			fontWeight: "400",
			shadow: { alpha: 0x26 / 0xff, blur: 4, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
