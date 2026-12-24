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
 * Source: downloaded `com.smartisanos.launcher.theme.clay_1.0.apk`.
 * Resources declare `smartisan_theme_clay` / “褐色” and complete all four
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_clay` for
 * the opened folder.
 */
export const clayLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_clay",
	displayName: "褐色",
	originalPackageName: "com.smartisanos.launcher.theme.clay",
	folderSurface: "dark",
	files,
	tokens: {
		// Source: `icon_light_shadow=false`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: package arrays [20,17,13]→white, [28,14,4,32], Cell [82,71,55], Dock [58,53,46].
			backgroundInitialColor: [0.2, 0.17, 0.13],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.28, 0.14, 0.04, 0.32],
			modes: completeMaterialUnlockModes([0.82, 0.71, 0.55], [0.58, 0.53, 0.46]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #fff8f2ee, #26000000, radius 4, dx 0, dy 3, bold=1.
			fill: 0xf8f2ee,
			fontWeight: "700",
			shadow: { alpha: 0x26 / 0xff, blur: 4, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			// Source: `page_title_text_color=#ffffffff`; unlike the Cell label above.
			fill: 0xffffff,
			fontWeight: "400",
			shadow: { alpha: 0x26 / 0xff, blur: 4, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
