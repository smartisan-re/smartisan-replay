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
 * Source: downloaded `com.smartisanos.launcher.theme.LiteraryYellow_6.0.1.apk`.
 * Its zh-rCN resource names `LiteraryYellow` “枯草”; all four phone grids are
 * complete. ThemeManager selects Wallpapers `wallpaper_preview_literary_yellow`
 * for the opened folder.
 */
export const literaryYellowLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "LiteraryYellow",
	displayName: "枯草",
	originalPackageName: "com.smartisanos.launcher.theme.LiteraryYellow",
	folderSurface: "light",
	files,
	tokens: {
		// Source: `icon_light_shadow=true`; package omits `icon_blend_color`.
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: package percentage arrays [19,18,9]→white, [24,15,0,18], [90,88,84].
			backgroundInitialColor: [0.19, 0.18, 0.09],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.24, 0.15, 0, 0.18],
			modes: completeMaterialUnlockModes([0.9, 0.88, 0.84]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #ffffeecd, transparent shadow, radius 1, dx 0, dy 3, bold=1.
			fill: 0xffeecd,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xffeecd,
			fontWeight: "400",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
