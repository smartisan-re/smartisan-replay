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
 * Source: downloaded `com.smartisanos.launcher.theme.LiteraryCyan_6.0.1.apk`.
 * Its zh-rCN resource names `LiteraryCyan` “錆青磁”; all four phone grids are
 * complete. ThemeManager selects Wallpapers `wallpaper_preview_literary_cyan`
 * for the opened folder.
 */
export const literaryCyanLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "LiteraryCyan",
	displayName: "錆青磁",
	originalPackageName: "com.smartisanos.launcher.theme.LiteraryCyan",
	folderSurface: "light",
	files,
	tokens: {
		// Source: `icon_light_shadow=true`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package percentage arrays [3,11,12]→white, [0,6,7,18], [76,82,82].
			backgroundInitialColor: [0.03, 0.11, 0.12],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0, 0.06, 0.07, 0.18],
			modes: completeMaterialUnlockModes([0.76, 0.82, 0.82]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #fffff3dc, transparent shadow, radius 1, dx 0, dy 3, bold=1.
			fill: 0xfff3dc,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xfff3dc,
			fontWeight: "400",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
