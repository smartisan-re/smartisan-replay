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
 * Source: downloaded `com.smartisanos.launcher.theme.leather_1.0.apk`.
 * Resources declare `smartisan_theme_leather` / “皮革” and complete all
 * phone grids. ThemeManager selects Wallpapers `wallpaper_preview_mocha` for the
 * opened folder.
 */
export const leatherLauncherTheme: LauncherTheme = createCompleteMaterialTheme({
	id: "smartisan_theme_leather",
	displayName: "皮革",
	originalPackageName: "com.smartisanos.launcher.theme.leather",
	folderSurface: "dark",
	files,
	tokens: {
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: [20,16,12]→white, [16,8,0,50], Cell [71,65,57], Dock [58,53,46].
			backgroundInitialColor: [0.2, 0.16, 0.12],
			backgroundTargetColor: [1, 1, 1],
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0.16, 0.08, 0, 0.5],
			modes: completeMaterialUnlockModes([0.71, 0.65, 0.57], [0.58, 0.53, 0.46]),
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: #ccfbf7ee, #26000000 shadow, radius 4, dx 0, dy 3, bold=1.
			fill: 0xfbf7ee,
			alpha: 0xcc / 0xff,
			fontWeight: "700",
			shadow: { alpha: 0x26 / 0xff, blur: 4, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			fill: 0xfbf7ee,
			alpha: 0xcc / 0xff,
			fontWeight: "400",
			shadow: { alpha: 0x26 / 0xff, blur: 4, color: 0x000000, dx: 0, dy: 3 },
		},
	},
});
