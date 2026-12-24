import type { CellLiftShadowGeometry, LauncherGridMode } from "../../layout/design";
import {
	backdropCompositeThemeSurface,
	originalThemeIconPresentation,
	themeBackdropReference,
	type LauncherTheme,
	type TransparentThemeId,
	type ThemeToneVariant,
	type ThemeRgb,
	type ThemeTextStyle,
} from "../contract";
import {
	sharedFolderChildLabelStyle,
	sharedFolderPreview,
	sharedThemeAssets,
	sharedTransparentCellTexture,
} from "../shared";
import {
	createTransparentPageBrickSurfaces,
	createTransparentPageInteraction,
	createTransparentThemeBackdrop,
	type TransparentPageBrickStyle,
	type TransparentThemeOptions,
} from "../transparent";
import dotFixedUrl from "./assets/dot_fix.png?url";
import dotMovingUrl from "./assets/dot_move.png?url";
import dotShadowUrl from "./assets/dot_shadow.png?url";
import navigationBarUrl from "./assets/navigation_bar.png?url";
import trashUrl from "./assets/trash.png?url";
import trashShadowUrl from "./assets/trash_shadow.png?url";

export const TRANSPARENT_LAUNCHER_THEME_ID: TransparentThemeId = "smartisan_theme_trans";
export const TRANSPARENT_LAUNCHER_THEME_NAME = "透明";

const folderSurface = "transparent" as const;
const whiteRgb = [1, 1, 1] as const satisfies ThemeRgb;
const sharedAssets = sharedThemeAssets();
const modeFiles = import.meta.glob<string>("./assets/{9,12,16,20}/*.png", {
	eager: true,
	query: "?url",
	import: "default",
});

/**
 * User-requested textured comparison branch: its package shadow files do not
 * consistently follow the reachable clear runtime's `_trans` layout family.
 * These are the authored shadow canvases and their nominal transparent Cell
 * openings. MODE_12 is the visible mismatch: 468×564 surrounds 360×420,
 * whereas the clear runtime would scale against 468×544 / 360×400 and leave a
 * gap below the retained textured brick.
 */
const TRANSPARENT_TEXTURED_CELL_LIFT_SHADOW_GEOMETRY = {
	9: {
		source: "theme-assets",
		imageWidth: 468,
		imageHeight: 624,
		contentWidth: 360,
		contentHeight: 480,
	},
	12: {
		source: "theme-assets",
		imageWidth: 468,
		imageHeight: 564,
		contentWidth: 360,
		contentHeight: 420,
	},
	16: {
		source: "theme-assets",
		imageWidth: 374,
		imageHeight: 508,
		contentWidth: 270,
		contentHeight: 366,
	},
	20: {
		source: "theme-assets",
		imageWidth: 376,
		imageHeight: 494,
		contentWidth: 270,
		contentHeight: 346,
	},
} as const satisfies Record<LauncherGridMode, CellLiftShadowGeometry>;

function modeFile(mode: LauncherGridMode, name: string) {
	const value = modeFiles[`./assets/${mode}/${name}`];
	if (!value) throw new RangeError(`Missing transparent theme mode asset ${mode}/${name}`);
	return value;
}

function modeAssets(mode: LauncherGridMode, pageBrickStyle: TransparentPageBrickStyle) {
	const folder = sharedFolderPreview(folderSurface, mode);
	return {
		mode,
		sourceMode: mode,
		folderSourceMode: folder.sourceMode,
		// Source: transparent `view/h.d()` alpha-blends package `dock_back.png`
		// over the same scene wallpaper. The semantic Web composite preserves
		// that result with exact Dock dimensions and also survives page capture.
		dockBackground: backdropCompositeThemeSurface(modeFile(mode, "dock_back.png")),
		folderPreviews: folder.assets,
		// The textured comparison branch keeps package `backN`; the runtime branch
		// uses Launcher-owned `trans.png`. Resources and interaction are selected
		// through the same shared protocol rather than mixed independently.
		pageBricks: createTransparentPageBrickSurfaces(
			mode,
			pageBrickStyle,
			sharedTransparentCellTexture,
			(index) => modeFile(mode, `back${index}.png`),
		),
		// User-requested source-comparison branch: the optional textured Cell
		// carries its package shadow; the runtime-clear Cell owns no brick layer.
		...(pageBrickStyle === "textured"
			? {
					cellLift: {
						shadow: {
							texture: modeFile(mode, "brick_up_shadow.png"),
							geometry: TRANSPARENT_TEXTURED_CELL_LIFT_SHADOW_GEOMETRY[mode],
						},
					},
				}
			: {}),
	} as const;
}

function unlockMode(mode: LauncherGridMode) {
	return {
		cellInitialColors: Array.from({ length: mode }, () => whiteRgb),
		dockInitialColor: whiteRgb,
	};
}

function foregroundTextStyle(toneVariant: ThemeToneVariant): ThemeTextStyle {
	const light = toneVariant === "light";
	return {
		// Source: Trans APK `def_apps_text_color`: #ccffffff; `_light`: #9e000000;
		// `text_typeface_bold` and `_light` both resolve to 1.
		fill: light ? 0x000000 : 0xffffff,
		alpha: light ? 0x9e / 0xff : 0xcc / 0xff,
		fontWeight: "700",
		// Source: normal shadow #4c000000; the light variant is transparent.
		shadow: {
			alpha: light ? 0 : 0x4c / 0xff,
			blur: 1,
			color: 0x000000,
			dx: 0,
			dy: 3,
		},
	};
}

/**
 * Runtime-resolved transparent appearance.
 *
 * Source: LauncherSmartisanThemeTrans.apk package
 * `com.smartisanos.launcher.theme.trans`. Its own `theme_id` resource
 * incorrectly says `smartisan_theme_aero`; Launcher `ThemeManager`'s explicit
 * transparent-package selection is authoritative.
 */
export function createTransparentLauncherTheme({
	blurWallpaper,
	contentTone,
	pageBrickStyle,
	wallpaper,
}: Readonly<TransparentThemeOptions>): Extract<LauncherTheme, { appearanceMode: "transparent" }> {
	const foreground = foregroundTextStyle(contentTone);
	return {
		id: TRANSPARENT_LAUNCHER_THEME_ID,
		appearanceMode: "transparent",
		displayName: TRANSPARENT_LAUNCHER_THEME_NAME,
		folderSurface,
		interaction: createTransparentPageInteraction(pageBrickStyle),
		originalPackageName: "com.smartisanos.launcher.theme.trans",
		modes: {
			9: modeAssets(9, pageBrickStyle),
			12: modeAssets(12, pageBrickStyle),
			16: modeAssets(16, pageBrickStyle),
			20: modeAssets(20, pageBrickStyle),
		},
		assets: {
			background: createTransparentThemeBackdrop(wallpaper, blurWallpaper),
			appLaunch: { side: { kind: "surface-edges" } },
			folder: {
				...sharedAssets.folder,
				// Source: `FolderPageView.Q0()` resolves transparent `background.png`.
				backdrop: themeBackdropReference("surface"),
			},
			pageDots: { fixed: dotFixedUrl, moving: dotMovingUrl, shadow: dotShadowUrl },
			systemBars: {
				// Source: `NavigationBar` composites `navigation_bar.png` over
				// `background.png` with exact full-width geometry.
				navigation: backdropCompositeThemeSurface(navigationBarUrl),
			},
			trash: { body: trashUrl, shadow: trashShadowUrl },
			pageMotion: sharedAssets.pageMotion,
		},
		tokens: {
			// Source: `Constants.setIconType()` overrides both transparent themes
			// to the Transparent icon family; no package blend integer is present.
			icon: originalThemeIconPresentation("transparent", "archive-default"),
			unlock: {
				// Source: Trans arrays use background 0→100 and white Cell/Dock
				// channels for both normal and `_light` variants.
				backgroundInitialColor: [0, 0, 0],
				backgroundTargetColor: whiteRgb,
				// Source: original transparent runtime suppresses CellRect[17]. The
				// optional textured comparison branch intentionally retains the current
				// material-Cell inner shadow together with its page brick.
				cellShadow: pageBrickStyle === "textured" ? "inner-shadow" : "none",
				// Source: Trans shadow arrays are [0,0,0,38] normally and
				// [0,0,0,16] for the wallpaper-resolved `_light` variant.
				cellShadowInitialColor: contentTone === "light" ? [0, 0, 0, 0.16] : [0, 0, 0, 0.38],
				modes: {
					9: unlockMode(9),
					12: unlockMode(12),
					16: unlockMode(16),
					20: unlockMode(20),
				},
			},
			pageMotion: {
				// Transparent mode forces effect 0, but the complete render contract
				// retains the original defaults from RotateIcon, SplitIcon, GatherIcon,
				// RotatePage and Louver.
				rotateIconBackgroundTone: 0.5,
				splitIconBackgroundTone: 0.7,
				gatherIconBackgroundTone: 0.7,
				rotatePageBackgroundTone: 0.6,
				louverBackgroundTone: 0.5,
			},
			cellLabel: foreground,
			// The Trans APK has no `app_name_color_in_folder`; Constants falls
			// back to the main Launcher's folder-child text resource.
			folderChildLabel: sharedFolderChildLabelStyle,
			// Source: Trans title colors match its app-label tone pair, while the
			// phone-only `d0.o` path forces Typeface.NORMAL independently.
			folderTitle: { ...foreground, fontWeight: "400" },
		},
	};
}

/** Factory registration consumed by the appearance-level theme registry. */
export const transparentLauncherThemeDefinition = {
	create: createTransparentLauncherTheme,
	defaultPreferences: {
		// Source: the reference handset and runtime `trans.png` resolver show clear
		// page slots; its independent wallpaper-blur setting is disabled.
		blurWallpaper: false,
		pageBrickStyle: "clear",
	},
	displayName: TRANSPARENT_LAUNCHER_THEME_NAME,
	id: TRANSPARENT_LAUNCHER_THEME_ID,
	supportsPageBrickStyleSelection: true,
} as const;
