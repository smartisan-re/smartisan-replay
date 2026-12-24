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
 * Source: downloaded `com.smartisanos.launcher.theme.LiteraryWhite_6.0.1.apk`.
 * Its zh-rCN resource names `LiteraryWhite` “遠州鼠”; all four phone grids are
 * complete. ThemeManager selects Wallpapers `wallpaper_preview_literary_white`
 * for the opened folder.
 */
export const literaryWhiteLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "LiteraryWhite",
	displayName: "遠州鼠",
	originalPackageName: "com.smartisanos.launcher.theme.LiteraryWhite",
	folderSurface: "light",
	files,
	tokens: {
		// Source: `icon_light_shadow=true`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package percentage arrays [16,14,10]→white, [8,6,0,18], [96,92,89].
			backgroundInitialColor: [0.16, 0.14, 0.1],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.08, 0.06, 0, 0.18],
			modes: completeMaterialUnlockModes([0.96, 0.92, 0.89]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #fff5e9d2, transparent shadow, radius 1, dx 0, dy 3, bold=1.
			fill: 0xf5e9d2,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xf5e9d2,
			fontWeight: "400",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
