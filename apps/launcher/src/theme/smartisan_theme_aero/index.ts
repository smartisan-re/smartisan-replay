import wallpaperUrl from "../../../../wallpapers/drawable-xxhdpi/smartisan_lockscreen_11.jpg?url";
import type { LauncherGridMode } from "../../layout/design";
import {
	backdropCompositeThemeSurface,
	originalThemeIconPresentation,
	type LauncherTheme,
	type ThemeRgb,
	type WallpaperThemeBackdrop,
	themeBackdropReference,
} from "../contract";
import { sharedFolderChildLabelStyle, sharedFolderPreview, sharedThemeAssets } from "../shared";
import dotFixedUrl from "./assets/dot_fix.png?url";
import dotMovingUrl from "./assets/dot_move.png?url";
import dotShadowUrl from "./assets/dot_shadow.png?url";
import navigationBarUrl from "./assets/navigation_bar.png?url";
import statusBarUrl from "./assets/status_bar.png?url";
import trashUrl from "./assets/trash.png?url";
import trashShadowUrl from "./assets/trash_shadow.png?url";

const folderSurface = "transparent" as const;
const whiteRgb = [1, 1, 1] as const satisfies ThemeRgb;
const sharedAssets = sharedThemeAssets();
const modeFiles = import.meta.glob<string>("./assets/{9,12,16,20}/*.png", {
	eager: true,
	query: "?url",
	import: "default",
});

function modeFile(mode: LauncherGridMode, name: string) {
	const value = modeFiles[`./assets/${mode}/${name}`];
	if (!value) throw new RangeError(`Missing Aero theme mode asset ${mode}/${name}`);
	return value;
}

function modeAssets(mode: LauncherGridMode) {
	const folder = sharedFolderPreview(folderSurface, mode);
	return {
		mode,
		sourceMode: mode,
		folderSourceMode: folder.sourceMode,
		dockBackground: backdropCompositeThemeSurface(modeFile(mode, "dock_back.png")),
		folderPreviews: folder.assets,
		pageBricks: Array.from({ length: mode }, (_, index) =>
			backdropCompositeThemeSurface(modeFile(mode, `back${index + 1}.png`), "cell-overlap-4"),
		),
		// Source: CellRect[16] remains enabled for normal-phone Aero, while
		// `CellOnPage.draw()` explicitly skips CellRect[18] for Gaussian themes.
		cellLift: {
			shadow: {
				texture: modeFile(mode, "brick_up_shadow.png"),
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
	wallpaper: wallpaperUrl,
	mapping: "center-cover",
	// Source: LauncherSmartisanNew `MainView.a(String,String)` creates Aero's
	// one-sixth-size radius-20 target; `GaussianBlurEffectMaterial` executes
	// three horizontal/vertical pass pairs.
	scene: { kind: "source" },
	surface: { kind: "gaussian", blur: { radius: 20, downsample: 6, passes: 3 } },
	// Source: LauncherSmartisanNew `b0/b.java a(Bitmap,float[])`.
	tone: { kind: "adaptive-black", base: 0.18, quadratic: 0.4, max: 0.55 },
} as const satisfies WallpaperThemeBackdrop;

/**
 * Source: LauncherSmartisanThemeAero.apk (`com.smartisanos.launcher.theme.aero`).
 * The main Launcher classifies `smartisan_theme_aero` as Gaussian but not as a
 * transparent theme, so its package foregrounds sample a generated wallpaper
 * texture through screen-space secondary UVs.
 */
export const aeroLauncherTheme: LauncherTheme = {
	id: "smartisan_theme_aero",
	appearanceMode: "material",
	displayName: "毛玻璃",
	folderSurface,
	interaction: {
		detachedBrick: "follow-cell",
		dragBackdrop: "live-local-gaussian",
		pressFeedback: { kind: "cell-shade" },
		slotMotionPresentation: "textured",
	},
	originalPackageName: "com.smartisanos.launcher.theme.aero",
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
			// Source: `FolderPageView.Q0()` uses `t_blur_background` for Aero.
			backdrop: themeBackdropReference("surface"),
		},
		pageDots: { fixed: dotFixedUrl, moving: dotMovingUrl, shadow: dotShadowUrl },
		systemBars: {
			// Source: original StatusBar/NavigationBar Gaussian branches use the
			// same secondary screen-space UV texture as Cell and Dock surfaces.
			navigation: backdropCompositeThemeSurface(navigationBarUrl),
			status: backdropCompositeThemeSurface(statusBarUrl),
		},
		trash: { body: trashUrl, shadow: trashShadowUrl },
		pageMotion: sharedAssets.pageMotion,
	},
	tokens: {
		// Source: Aero `icon_light_shadow=false`; no package blend integer.
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: Aero `background_init_color_for_unlock_animation`: 0→100;
			// Cell/Dock arrays for 9/16 are all 100 and 12/20 use the white fallback.
			backgroundInitialColor: [0, 0, 0],
			backgroundTargetColor: whiteRgb,
			cellShadow: "inner-shadow",
			// Source: normal-tone Aero `shadow_init_color_for_unlock_animation`
			// [0,0,0,38]. This material theme does not resolve a light text variant.
			cellShadowInitialColor: [0, 0, 0, 0.38],
			modes: {
				9: unlockMode(9),
				12: unlockMode(12),
				16: unlockMode(16),
				20: unlockMode(20),
			},
		},
		pageMotion: {
			// Source: `PageScrollAnimationRotateIcon.getBackgroundColor()` default branch.
			rotateIconBackgroundTone: 0.5,
			// Source: `PageScrollAnimationSplitIcon.getBackgroundColor()` default branch.
			splitIconBackgroundTone: 0.7,
			// Source: `PageScrollAnimationGatherIcon.getBackgroundColor()` default branch.
			gatherIconBackgroundTone: 0.7,
			// Source: `PageScrollAnimationRotatePage.A()` default K branch.
			rotatePageBackgroundTone: 0.6,
			// Source: `PageScrollAnimationLouver.y()` default K branch.
			louverBackgroundTone: 0.5,
		},
		cellLabel: {
			// Source: Aero `def_apps_text_color`, `def_apps_shadow_color`, and
			// `text_typeface_bold=1` consumed by `d0.g`.
			fill: 0xffffff,
			fontWeight: "700",
			shadow: { alpha: 0x4c / 0xff, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			// Source: Aero title colors plus phone `d0.o`'s forced normal typeface.
			fill: 0xffffff,
			fontWeight: "400",
			shadow: { alpha: 0x4c / 0xff, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		},
	},
};
