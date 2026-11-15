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
 * Source: downloaded `com.smartisanos.launcher.theme.LiteraryPurple_6.0.1.apk`.
 * Its zh-rCN resource names `LiteraryPurple` “鳩羽紫”; all four phone grids are
 * complete. ThemeManager selects Wallpapers `wallpaper_preview_literary_purple`
 * for the opened folder.
 */
export const literaryPurpleLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "LiteraryPurple",
	displayName: "鳩羽紫",
	originalPackageName: "com.smartisanos.launcher.theme.LiteraryPurple",
	folderSurface: "dark",
	files,
	tokens: {
		// Source: `icon_light_shadow=false`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: package percentage arrays [9,8,10]→white, [4,0,6,24], [82,82,90].
			backgroundInitialColor: [0.09, 0.08, 0.1],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.04, 0, 0.06, 0.24],
			modes: completeMaterialUnlockModes([0.82, 0.82, 0.9]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #ffe7dcc5, transparent shadow, radius 1, dx 0, dy 3, bold=1.
			fill: 0xe7dcc5,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xe7dcc5,
			fontWeight: "400",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
