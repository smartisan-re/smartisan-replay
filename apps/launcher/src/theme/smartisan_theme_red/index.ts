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
 * Source: downloaded `com.smartisanos.launcher.theme.red_1.0.apk`.
 * Resources declare `smartisan_theme_red` / “红色” and complete all four
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_2` for the
 * opened folder.
 */
export const redLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_red",
	displayName: "红色",
	originalPackageName: "com.smartisanos.launcher.theme.red",
	folderSurface: "light",
	files,
	tokens: {
		// Source: `icon_light_shadow=true`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package percentage arrays [20,15,15]→white, [14,0,0,36], [72,54,54].
			backgroundInitialColor: [0.2, 0.15, 0.15],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.14, 0, 0, 0.36],
			modes: completeMaterialUnlockModes([0.72, 0.54, 0.54]),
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
