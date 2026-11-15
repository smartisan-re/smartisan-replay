import type { LauncherGridMode } from "../../layout/design";
import {
	originalThemeIconPresentation,
	textureThemeBackdrop,
	textureThemeSurface,
	type LauncherTheme,
	type ThemeRgb,
} from "../contract";
import { sharedFolderChildLabelStyle, sharedFolderPreview, sharedThemeAssets } from "../shared";
import backgroundUrl from "./assets/background.png?url";
import dotFixedUrl from "./assets/dot_fix.png?url";
import dotMovingUrl from "./assets/dot_move.png?url";
import dotShadowUrl from "./assets/dot_shadow.png?url";
import appLaunchSideUrl from "./assets/flip_anim_side.png?url";
import folderBackdropUrl from "./assets/folder_open_background.jpg?url";
import navigationBarUrl from "./assets/navigation_bar.png?url";
import statusBarUrl from "./assets/status_bar.png?url";
import trashUrl from "./assets/trash.png?url";
import trashShadowUrl from "./assets/trash_shadow.png?url";

const folderSurface = "dark" as const;
const whiteRgb = [1, 1, 1] as const satisfies ThemeRgb;
const sharedAssets = sharedThemeAssets();
const modeFiles = import.meta.glob<string>("./assets/mode/**/*.png", {
	eager: true,
	query: "?url",
	import: "default",
});

function modeFile(mode: 12 | 20, name: string) {
	const value = modeFiles[`./assets/mode/${mode}/${name}`];
	if (!value) throw new RangeError(`Missing black theme mode asset ${mode}/${name}`);
	return value;
}

function modeAssets(mode: LauncherGridMode, sourceMode: 12 | 20) {
	const folder = sharedFolderPreview(folderSurface, mode);
	return {
		mode,
		sourceMode,
		folderSourceMode: folder.sourceMode,
		dockBackground: textureThemeSurface(modeFile(sourceMode, "dock_back.png")),
		folderPreviews: folder.assets,
		pageBricks: Array.from({ length: mode }, (_, index) =>
			textureThemeSurface(modeFile(sourceMode, `back${index + 1}.png`)),
		),
		// Source: non-Gaussian `CellOnPage` creates CellRect[16]/[18] from
		// these two mode-local files when the Cell is lifted.
		cellLift: {
			shadow: {
				texture: modeFile(sourceMode, "brick_up_shadow.png"),
				geometry: { source: "launcher-layout", family: "standard" },
			},
			overlay: modeFile(sourceMode, "brick_up_overlay.png"),
		},
	} as const;
}

function unlockMode(mode: LauncherGridMode) {
	return {
		cellInitialColors: Array.from({ length: mode }, () => whiteRgb),
		dockInitialColor: whiteRgb,
	};
}

/**
 * Source: LauncherSmartisanNew `Constants.DEFAULT_THEME_ID`, main APK
 * `Textures/1080p/{12,...}` and `res/values/colors.xml`. The default theme is
 * hosted by the Launcher package itself instead of a separate resource APK.
 * This ROM only contains black mode textures for `/12` and `/20`; the explicit
 * 9→12 and 16→20 mode bundles preserve authentic same-column-family assets and
 * record the fallback in `sourceMode` instead of fabricating missing textures.
 */
export const blackLauncherTheme: LauncherTheme = {
	id: "smartisan_theme_black",
	appearanceMode: "material",
	displayName: "经典黑",
	folderSurface,
	interaction: {
		detachedBrick: "follow-cell",
		dragBackdrop: "none",
		pressFeedback: { kind: "cell-shade" },
		slotMotionPresentation: "textured",
	},
	originalPackageName: "com.smartisanos.launcher",
	modes: {
		9: modeAssets(9, 12),
		12: modeAssets(12, 12),
		16: modeAssets(16, 20),
		20: modeAssets(20, 20),
	},
	assets: {
		background: textureThemeBackdrop(backgroundUrl),
		appLaunch: {
			// Source: default-theme `ResourceValue.path(ICON_SHOOTER_EDGE_ICON)`
			// resolves the main Launcher's root 18×72 asset.
			side: { kind: "texture", texture: appLaunchSideUrl },
		},
		folder: {
			...sharedAssets.folder,
			// Source: `Utils.g()` fallback for DEFAULT_THEME_ID resolves main APK
			// `Textures/1080p/folder/folder_open_bg_default.jpg`.
			backdrop: textureThemeBackdrop(folderBackdropUrl),
		},
		pageDots: { fixed: dotFixedUrl, moving: dotMovingUrl, shadow: dotShadowUrl },
		systemBars: {
			navigation: textureThemeSurface(navigationBarUrl),
			status: textureThemeSurface(statusBarUrl),
		},
		trash: { body: trashUrl, shadow: trashShadowUrl },
		pageMotion: sharedAssets.pageMotion,
	},
	tokens: {
		// Source: the main theme object keeps `icon_light_shadow=false`; the
		// missing `icon_blend_color` resource takes Constants' neutral 0.5.
		icon: originalThemeIconPresentation("dark", "archive-default"),
		unlock: {
			// Source: main APK arrays `*_init_color_for_unlock_animation*`.
			// Cell/Dock channels are 100%; background is [10,10,12]→[100,100,100].
			backgroundInitialColor: [0.1, 0.1, 0.12],
			backgroundTargetColor: whiteRgb,
			cellShadow: "inner-shadow",
			// Source: main APK `shadow_init_color_for_unlock_animation` [0,0,2,27].
			cellShadowInitialColor: [0, 0, 0.02, 0.27],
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
			// Source: LauncherSmartisanNew `PageScrollAnimationRotatePage.A()`;
			// theme ids outside green/cyan/light_wood/yellow use K=0.6.
			rotatePageBackgroundTone: 0.6,
			// Source: `PageScrollAnimationLouver.y()` uses K=0.5 outside its
			// separate green/cyan/light_wood/yellow legacy-id branch.
			louverBackgroundTone: 0.5,
		},
		cellLabel: {
			// Source: main Launcher `text_typeface_bold=1`; `d0.i()` applies it to `d0.g`.
			fill: 0xa0a0a0,
			fontWeight: "700",
			shadow: { alpha: 0.75, blur: 2, color: 0x000000, dx: 0, dy: 2 },
		},
		folderChildLabel: sharedFolderChildLabelStyle,
		folderTitle: {
			// Source: phone `FolderPageView.Z0() → d0.o` always selects Typeface.NORMAL.
			fill: 0xa0a0a0,
			fontWeight: "400",
			shadow: { alpha: 0.75, blur: 2, color: 0x000000, dx: 0, dy: 2 },
		},
	},
};
