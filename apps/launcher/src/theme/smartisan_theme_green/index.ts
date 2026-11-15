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
 * Source: downloaded `com.smartisanos.launcher.theme.green_1.0.apk`.
 * Resources declare `smartisan_theme_green` / “绿色” and complete all four
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_5` for the
 * opened folder.
 */
export const greenLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_green",
	displayName: "绿色",
	originalPackageName: "com.smartisanos.launcher.theme.green",
	folderSurface: "light",
	files,
	tokens: {
		// Source: `icon_light_shadow=true`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package percentage arrays [23,25,9]→white, [11,16,0,30], [82,83,72].
			backgroundInitialColor: [0.23, 0.25, 0.09],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.11, 0.16, 0, 0.3],
			modes: completeMaterialUnlockModes([0.82, 0.83, 0.72]),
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
