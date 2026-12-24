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
 * Source: downloaded `com.smartisanos.launcher.theme.winered_6.0.1.apk`.
 * Resources declare `smartisan_theme_wine_red` / “酒红” and complete all
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_wine_red` for the
 * opened folder.
 */
export const wineRedLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_wine_red",
	displayName: "酒红",
	originalPackageName: "com.smartisanos.launcher.theme.winered",
	folderSurface: "dark",
	files,
	tokens: {
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: package percentage arrays [10,5,5]→white, [6,0,0,24], [56,48,48].
			backgroundInitialColor: [0.1, 0.05, 0.05],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.06, 0, 0, 0.24],
			modes: completeMaterialUnlockModes([0.56, 0.48, 0.48]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #ffdfd2b8, transparent shadow, radius 1, dx 0, dy 3, bold=1.
			fill: 0xdfd2b8,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xdfd2b8,
			fontWeight: "400",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
