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
 * Source: downloaded `com.smartisanos.launcher.theme.LiteraryBrown_6.0.1.apk`.
 * Its zh-rCN resource names `LiteraryBrown` “落栗”; all four phone grids are
 * complete. ThemeManager selects Wallpapers `wallpaper_preview_literary_brown`
 * for the opened folder. Mode-local status-bar duplicates are not consumed by
 * original `StatusBar`, which resolves the package root `status_bar.png`.
 */
export const literaryBrownLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "LiteraryBrown",
	displayName: "落栗",
	originalPackageName: "com.smartisanos.launcher.theme.LiteraryBrown",
	folderSurface: "dark",
	files,
	tokens: {
		// Source: `icon_light_shadow=false`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: package percentage arrays [10,8,7]→white, [7,5,3,24], [70,60,58].
			backgroundInitialColor: [0.1, 0.08, 0.07],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.07, 0.05, 0.03, 0.24],
			modes: completeMaterialUnlockModes([0.7, 0.6, 0.58]),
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
