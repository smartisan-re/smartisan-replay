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
 * Source: downloaded `com.smartisanos.launcher.theme.orange_1.0.apk`.
 * Resources declare `smartisan_theme_orange` / “橙色” and complete all four
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_3` for the
 * opened folder.
 */
export const orangeLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_orange",
	displayName: "橙色",
	originalPackageName: "com.smartisanos.launcher.theme.orange",
	folderSurface: "dark",
	files,
	tokens: {
		// Source: `icon_light_shadow=false`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: package percentage arrays [25,23,13]→white, [30,15,3,38], [78,65,46].
			backgroundInitialColor: [0.25, 0.23, 0.13],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.3, 0.15, 0.03, 0.38],
			modes: completeMaterialUnlockModes([0.78, 0.65, 0.46]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #ffffffff, #4c000000, radius 1, dx 0, dy 3, bold=1.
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
