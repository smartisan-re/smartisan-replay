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
 * Source: downloaded `com.smartisanos.launcher.theme.lightwood_1.0.apk`.
 * Resources declare `smartisan_theme_light_wood` / “桦木” and complete all
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_light_wood` for the
 * opened folder.
 */
export const lightWoodLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_light_wood",
	displayName: "桦木",
	originalPackageName: "com.smartisanos.launcher.theme.lightwood",
	folderSurface: "light",
	files,
	tokens: {
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package percentage arrays [15,12,9]→white, [14,9,0,32], [95,82,68].
			backgroundInitialColor: [0.15, 0.12, 0.09],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.14, 0.09, 0, 0.32],
			modes: completeMaterialUnlockModes([0.95, 0.82, 0.68]),
		},
		pageMotion: greenCyanLightWoodYellowPageMotionTokens,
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
