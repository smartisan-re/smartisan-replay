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
 * Source: downloaded `com.smartisanos.launcher.theme.LiteraryPink_6.0.1.apk`.
 * Its zh-rCN resource names `LiteraryPink` “石竹”; all four phone grids are
 * complete. ThemeManager selects Wallpapers `wallpaper_preview_literary_pink`
 * for the opened folder.
 */
export const literaryPinkLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "LiteraryPink",
	displayName: "石竹",
	originalPackageName: "com.smartisanos.launcher.theme.LiteraryPink",
	folderSurface: "light",
	files,
	tokens: {
		// Source: `icon_light_shadow=true`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package percentage arrays [20,12,3]→white, [14,6,0,12], [97,86,78].
			backgroundInitialColor: [0.2, 0.12, 0.03],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.14, 0.06, 0, 0.12],
			modes: completeMaterialUnlockModes([0.97, 0.86, 0.78]),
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
