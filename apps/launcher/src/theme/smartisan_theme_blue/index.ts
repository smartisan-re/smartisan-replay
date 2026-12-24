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
 * Source: downloaded `com.smartisanos.launcher.theme.blue_1.0.apk`.
 * Resources declare `smartisan_theme_blue` / “蓝色” and complete all four
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_7` for the
 * opened folder.
 */
export const blueLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_blue",
	displayName: "蓝色",
	originalPackageName: "com.smartisanos.launcher.theme.blue",
	folderSurface: "dark",
	files,
	tokens: {
		// Source: `icon_light_shadow=false`; `icon_blend_color=0x94`.
		icon: originalThemeIconPresentation("dark", "archive-default", 0x94),
		unlock: {
			// Source: package percentage arrays [18,18,24]→white, [3,0,20,27], [82,82,86].
			backgroundInitialColor: [0.18, 0.18, 0.24],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.03, 0, 0.2, 0.27],
			modes: completeMaterialUnlockModes([0.82, 0.82, 0.86]),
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
