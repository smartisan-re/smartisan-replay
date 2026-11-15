import type { LauncherGridMode } from "../../layout/design";
import {
	backdropCompositeThemeSurface,
	originalThemeIconPresentation,
	themeBackdropReference,
	type LauncherTheme,
	type ThemeRgb,
	type WallpaperThemeBackdrop,
} from "../contract";
import {
	defaultMaterialPageMotionTokens,
	sharedFolderChildLabelStyle,
	sharedFolderPreview,
	sharedThemeAssets,
} from "../shared";
import backgroundUrl from "./assets/background.png?url";
import dotFixedUrl from "./assets/dot_fix.png?url";
import dotMovingUrl from "./assets/dot_move.png?url";
import dotShadowUrl from "./assets/dot_shadow.png?url";
import navigationBarUrl from "./assets/navigation_bar.png?url";
import statusBarUrl from "./assets/status_bar.png?url";
import trashUrl from "./assets/trash.png?url";
import trashShadowUrl from "./assets/trash_shadow.png?url";

type MistAssetMode = 9 | 12 | 16;

const folderSurface = "light" as const;
const whiteRgb = [1, 1, 1] as const satisfies ThemeRgb;
const sharedAssets = sharedThemeAssets();
const modeFiles = import.meta.glob<string>("./assets/{9,12,16}/*.png", {
	eager: true,
	query: "?url",
	import: "default",
});

function modeFile(mode: MistAssetMode, name: string) {
	const value = modeFiles[`./assets/${mode}/${name}`];
	if (!value) throw new RangeError(`Missing Mist theme mode asset ${mode}/${name}`);
	return value;
}

// Source: the Mist 1.0 package contains only 9/16 mode families. The current
// Aero package shows the Launcher's compatibility topology: MODE_12 repeats
// MODE_9's final row, while MODE_20 repeats MODE_16's final row. Its MODE_12
// Dock is the top 420px of MODE_9 and MODE_20 reuses MODE_16 byte-for-byte.
const sourceModeByMode = {
	9: 9,
	12: 9,
	16: 16,
	20: 16,
} as const satisfies Record<LauncherGridMode, 9 | 16>;

const sourceBrickNumbers = {
	9: [1, 2, 3, 4, 5, 6, 7, 8, 9],
	12: [1, 2, 3, 4, 5, 6, 7, 8, 9, 7, 8, 9],
	16: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
	20: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 13, 14, 15, 16],
} as const satisfies Record<LauncherGridMode, readonly number[]>;

function modeAssets(mode: LauncherGridMode) {
	const sourceMode = sourceModeByMode[mode];
	const derivedMode = (mode === 20 ? 16 : mode) as MistAssetMode;
	const folder = sharedFolderPreview(folderSurface, mode);
	return {
		mode,
		sourceMode,
		folderSourceMode: folder.sourceMode,
		dockBackground: backdropCompositeThemeSurface(modeFile(derivedMode, "dock_back.png")),
		folderPreviews: folder.assets,
		pageBricks: sourceBrickNumbers[mode].map((number) =>
			backdropCompositeThemeSurface(modeFile(sourceMode, `back${number}.png`)),
		),
		// Source: the old Gaussian phone branch keeps CellRect[16] but suppresses
		// CellRect[18]. MODE_12's shadow is the documented phone compatibility
		// derivative; MODE_20 reuses the exact MODE_16 source.
		cellLift: {
			shadow: {
				texture: modeFile(derivedMode, "brick_up_shadow.png"),
				geometry: { source: "launcher-layout", family: "standard" },
			},
		},
	} as const;
}

function unlockMode(mode: LauncherGridMode) {
	return {
		cellInitialColors: Array.from({ length: mode }, () => whiteRgb),
		dockInitialColor: whiteRgb,
	};
}

const background = {
	kind: "wallpaper",
	wallpaper: backgroundUrl,
	// Source: legacy `Utils.adjustLockscreenWallpaper()` center-crops every
	// non-transparent wallpaper to the runtime window ratio before scaling it to
	// the full window. The package bitmap is the Web fallback for the unavailable
	// WallpaperManager input and must pass through the same mapping.
	mapping: "center-cover",
	scene: { kind: "source" },
	// Source: MainView/MaterialDef use radius 20, a one-sixth target and three
	// horizontal/vertical pairs for non-large-screen Gaussian themes.
	surface: { kind: "gaussian", blur: { radius: 20, downsample: 6, passes: 3 } },
	// Source: MainView.setBackgroundMaskColor() darkens Aero only; Mist receives
	// no background mask despite sharing the Gaussian material pipeline.
	tone: { kind: "none" },
} as const satisfies WallpaperThemeBackdrop;

/**
 * Source: downloaded Mist 1.0 APK (`com.smartisanos.launcher.theme.mist`).
 * Smartisan Launcher 3.7.5 classifies `smartisan_theme_mist` as Gaussian but
 * not transparent. Launcher 8.5.3 rejects it because the package predates the
 * mandatory 12/20 resources, so those two modes are an explicit compatibility
 * reconstruction contained entirely in this theme package.
 */
export const mistLauncherTheme: LauncherTheme = {
	id: "smartisan_theme_mist",
	appearanceMode: "material",
	displayName: "白雾",
	folderSurface,
	interaction: {
		detachedBrick: "follow-cell",
		dragBackdrop: "live-local-gaussian",
		pressFeedback: { kind: "cell-shade" },
		slotMotionPresentation: "textured",
	},
	originalPackageName: "com.smartisanos.launcher.theme.mist",
	modes: {
		9: modeAssets(9),
		12: modeAssets(12),
		16: modeAssets(16),
		20: modeAssets(20),
	},
	assets: {
		background,
		appLaunch: { side: { kind: "surface-edges" } },
		folder: {
			...sharedAssets.folder,
			// Source: legacy FolderPageView uses the shared blurred wallpaper output
			// for every non-transparent Gaussian theme.
			backdrop: themeBackdropReference("surface"),
		},
		pageDots: { fixed: dotFixedUrl, moving: dotMovingUrl, shadow: dotShadowUrl },
		systemBars: {
			// Source: Gaussian status/navigation surfaces use the same screen-space
			// secondary texture. The package predates gesture navigation, so the Web
			// navigation foreground is a documented status-material derivative.
			navigation: backdropCompositeThemeSurface(navigationBarUrl),
			status: backdropCompositeThemeSurface(statusBarUrl),
		},
		trash: { body: trashUrl, shadow: trashShadowUrl },
		pageMotion: sharedAssets.pageMotion,
	},
	tokens: {
		// Source: Mist `icon_light_shadow=true`; no package blend integer.
		icon: originalThemeIconPresentation("light", "archive-default"),
		unlock: {
			// Source: Mist arrays declare background 0→100, all-white 9/16 Cell/Dock
			// colors and [0,0,0,16] for the unlock-only inner shadow. Missing 12/20
			// arrays follow Launcher fallback white.
			backgroundInitialColor: [0, 0, 0],
			backgroundTargetColor: whiteRgb,
			cellShadow: "inner-shadow",
			cellShadowInitialColor: [0, 0, 0, 0.16],
			modes: {
				9: unlockMode(9),
				12: unlockMode(12),
				16: unlockMode(16),
				20: unlockMode(20),
			},
		},
		pageMotion: defaultMaterialPageMotionTokens,
		cellLabel: {
			// Source: Mist `def_apps_text_color=#66000000`, transparent shadow,
			// radius 1/dx 0/dy 3 and `text_typeface_bold=1`.
			fill: 0x000000,
			alpha: 0x66 / 0xff,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			// Source: Mist page-title resources plus the phone title paint's forced
			// normal typeface.
			fill: 0x000000,
			alpha: 0x66 / 0xff,
			fontWeight: "400",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
};
