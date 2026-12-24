import { originalThemeIconPresentation, type LauncherTheme } from "../contract";
import {
	completeMaterialUnlockModes,
	createCompleteMaterialTheme,
	greenCyanLightWoodYellowPageMotionTokens,
	sharedFolderChildLabelStyle,
} from "../shared";

const files = import.meta.glob<string>("./assets/**/*.{jpg,png}", {
	eager: true,
	query: "?url",
	import: "default",
});

/**
 * Source: downloaded `com.smartisanos.launcher.theme.yellow_1.0.apk`.
 * Resources declare `smartisan_theme_yellow` / “黄色” and complete all four
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_4` for the
 * opened folder.
 */
export const yellowLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_yellow",
	displayName: "黄色",
	originalPackageName: "com.smartisanos.launcher.theme.yellow",
	folderSurface: "light",
	files,
	tokens: {
		// Source: `icon_light_shadow=true`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package percentage arrays [18,18,9]→white, [18,16,0,32], [90,88,84].
			backgroundInitialColor: [0.18, 0.18, 0.09],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.18, 0.16, 0, 0.32],
			modes: completeMaterialUnlockModes([0.9, 0.88, 0.84]),
		},
		pageMotion: greenCyanLightWoodYellowPageMotionTokens,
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
