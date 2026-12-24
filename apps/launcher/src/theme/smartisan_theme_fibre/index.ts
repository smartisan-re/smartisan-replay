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
 * Source: downloaded `com.smartisanos.launcher.theme.fibre_1.0.apk`.
 * Resources declare `smartisan_theme_fibre` / “浅灰” and complete all four
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_fibre` for
 * the opened folder. Dormant package `page_cover_fg` files have no recovered
 * Launcher consumer and are intentionally outside this desktop contract.
 */
export const fibreLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_fibre",
	displayName: "浅灰",
	originalPackageName: "com.smartisanos.launcher.theme.fibre",
	folderSurface: "light",
	files,
	tokens: {
		// Source: `icon_light_shadow=true`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package arrays [15,15,17]→white, [15,15,16,32], Cell [71,71,73], Dock [64,64,65].
			backgroundInitialColor: [0.15, 0.15, 0.17],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.15, 0.15, 0.16, 0.32],
			modes: completeMaterialUnlockModes([0.71, 0.71, 0.73], [0.64, 0.64, 0.65]),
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
