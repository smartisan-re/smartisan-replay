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
 * Source: downloaded `com.smartisanos.launcher.theme.purple_1.0.apk`.
 * Resources declare `smartisan_theme_purple` / “紫色” and complete all four
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_8` for the
 * opened folder.
 */
export const purpleLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_purple",
	displayName: "紫色",
	originalPackageName: "com.smartisanos.launcher.theme.purple",
	folderSurface: "dark",
	files,
	tokens: {
		// Source: `icon_light_shadow=false`; `icon_blend_color=0x94`.
		icon: originalThemeIconPresentation("dark", "archive-default", 0x94),
		unlock: {
			// Source: package percentage arrays [31,12,27]→white, [13,5,18,27], [87,80,88].
			backgroundInitialColor: [0.31, 0.12, 0.27],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.13, 0.05, 0.18, 0.27],
			modes: completeMaterialUnlockModes([0.87, 0.8, 0.88]),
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
