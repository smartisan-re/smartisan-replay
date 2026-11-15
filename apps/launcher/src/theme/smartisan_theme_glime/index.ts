import type { CellLiftShadowGeometry, LauncherGridMode } from "../../layout/design";
import {
	backdropCompositeThemeSurface,
	originalThemeIconPresentation,
	themeBackdropReference,
	type LauncherTheme,
	type ThemeRgb,
	type ThemeTextStyle,
	type TransparentThemeId,
} from "../contract";
import { sharedThemeAssets, sharedTransparentCellTexture } from "../shared";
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
import folderPreview12TwoByTwoUrl from "./assets/folder/12/folder_2_2.png?url";
import folderPreview12ThreeByThreeUrl from "./assets/folder/12/folder_3_3.png?url";
import folderPreview20TwoByTwoUrl from "./assets/folder/20/folder_2_2.png?url";
import folderPreview20ThreeByThreeUrl from "./assets/folder/20/folder_3_3.png?url";
import folderBookcaseUrl from "./assets/folder/folder_open_3_3.png?url";
import folderBookcaseCoverUrl from "./assets/folder/folder_open_3_3_cover.png?url";
import navigationBarUrl from "./assets/navigation_bar.png?url";
import trashUrl from "./assets/trash.png?url";
import trashShadowUrl from "./assets/trash_shadow.png?url";

export const GLIME_LAUNCHER_THEME_ID: TransparentThemeId = "smartisan_theme_glime";
export const GLIME_LAUNCHER_THEME_NAME = "半明冰";

const whiteRgb = [1, 1, 1] as const satisfies ThemeRgb;
const sharedAssets = sharedThemeAssets();
const modeFiles = import.meta.glob<string>("./assets/{9,12,16,20}/*.png", {
	eager: true,
	query: "?url",
	import: "default",
});

/**
 * Manual small-screen adaptation: the reachable original Glime large-screen
 * branch draws neither these dormant `backN` textures nor their lift shadow.
 * In every package mode, however, `brick_up_shadow.png` has a transparent
 * opening exactly equal to the authored `backN.png` canvas. Preserve that
 * asset-local frame relationship after the Web renderer expands `backN` to a
 * phone Cell. This matters most for MODE_12: its pair is 348×450 / 312×414,
 * not the normal transparent-phone XML pair 468×544 / 360×400.
 */
const GLIME_CELL_LIFT_SHADOW_GEOMETRY = {
	9: {
		source: "theme-assets",
		imageWidth: 468,
		imageHeight: 598,
		contentWidth: 360,
		contentHeight: 460,
	},
	12: {
		source: "theme-assets",
		imageWidth: 348,
		imageHeight: 450,
		contentWidth: 312,
		contentHeight: 414,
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
		imageWidth: 374,
		imageHeight: 508,
		contentWidth: 270,
		contentHeight: 366,
	},
} as const satisfies Record<LauncherGridMode, CellLiftShadowGeometry>;

function modeFile(mode: LauncherGridMode, name: string) {
	const value = modeFiles[`./assets/${mode}/${name}`];
	if (!value) throw new RangeError(`Missing Glime theme mode asset ${mode}/${name}`);
	return value;
}

function folderPreview(mode: LauncherGridMode) {
	// Source: the Glime package supplies closed `folder/trans` assets only for
	// 12 and 20. Legacy 9/16 therefore use the matching 3-/4-column family,
	// exactly like the Launcher's `ResourceValue` fallback convention.
	return mode === 9 || mode === 12
		? ({
				sourceMode: 12,
				assets: {
					twoByTwo: folderPreview12TwoByTwoUrl,
					threeByThree: folderPreview12ThreeByThreeUrl,
				},
			} as const)
		: ({
				sourceMode: 20,
				assets: {
					twoByTwo: folderPreview20TwoByTwoUrl,
					threeByThree: folderPreview20ThreeByThreeUrl,
				},
			} as const);
}

function modeAssets(mode: LauncherGridMode, pageBrickStyle: TransparentPageBrickStyle) {
	const folder = folderPreview(mode);
	return {
		mode,
		sourceMode: mode,
		folderSourceMode: folder.sourceMode,
		// Manual small-screen adaptation (not an original reachable phone branch):
		// Glime's 386x10 `dock_back.png` has identical rows and a separator only on
		// its right edge; the reachable large-screen Launcher hides this surface.
		// Rotate that exact strip counter-clockwise so its side separator becomes
		// the top edge expected by the replica's bottom Dock. `page_bg.png` and all
		// other large-screen layout resources remain excluded.
		dockBackground: backdropCompositeThemeSurface(
			modeFile(mode, "dock_back.png"),
			"exact",
			"counter-clockwise-90",
		),
		folderPreviews: folder.assets,
		pageBricks: createTransparentPageBrickSurfaces(
			mode,
			pageBrickStyle,
			sharedTransparentCellTexture,
			(index) => modeFile(mode, `back${index}.png`),
		),
		// User-requested phone adaptation: the dormant textured family carries
		// Glime's own shadow; the reachable large-screen-style clear branch does not.
		...(pageBrickStyle === "textured"
			? {
					cellLift: {
						shadow: {
							texture: modeFile(mode, "brick_up_shadow.png"),
							geometry: GLIME_CELL_LIFT_SHADOW_GEOMETRY[mode],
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

const glimeAppTextStyle = {
	// Source: Glime `def_apps_text_color` and `app_name_color_in_folder` are
	// #ccffffff in normal and `_light`; `text_typeface_bold=1` and the matching
	// shadow colors are fully clear. `d0.g` and `d0.p` both consume that flag.
	fill: 0xffffff,
	alpha: 0xcc / 0xff,
	fontWeight: "700",
	shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
} as const satisfies ThemeTextStyle;

const glimeFolderTitleTextStyle = {
	...glimeAppTextStyle,
	// Glime is reachable only in large-screen mode in the ROM, where `d0.o` is
	// bold. This explicit phone adaptation follows the small-screen `d0.o` branch,
	// which forces Typeface.NORMAL while retaining Glime's title color/shadow.
	fontWeight: "400",
} as const satisfies ThemeTextStyle;

/**
 * Small-screen Glime adaptation.
 *
 * The current ROM only makes this package reachable while
 * `ENABLE_LARGE_SCREEN_MODE` is true. The package nevertheless contains exact
 * 9/12/16/20 phone Cell and Dock families plus official 9/16 phone previews.
 * This factory maps those phone assets onto the existing transparent-theme
 * runtime contract and intentionally excludes every large-screen page-card
 * resource and interaction.
 */
export function createGlimeLauncherTheme({
	blurWallpaper,
	contentTone,
	pageBrickStyle,
	wallpaper,
}: Readonly<TransparentThemeOptions>): Extract<LauncherTheme, { appearanceMode: "transparent" }> {
	return {
		id: GLIME_LAUNCHER_THEME_ID,
		appearanceMode: "transparent",
		displayName: GLIME_LAUNCHER_THEME_NAME,
		folderSurface: "transparent",
		interaction: createTransparentPageInteraction(pageBrickStyle),
		originalPackageName: "com.smartisanos.launcher.theme.glime",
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
				// Source: `FolderPageView.Q0()` resolves runtime `background.png` for
				// transparent themes; the bookcase and cover stay package-owned.
				// Small-screen adaptation requested by the user: when normalized into
				// the 1080×1356 phone geometry, this large-screen resource's Alpha
				// bounds are about 1042×1310 versus the Launcher's phone bookcase
				// 938×1167. A 0.89 uniform scale matches the limiting height ratio
				// (1167 / 1310) without changing folder children or transition paths.
				backdrop: themeBackdropReference("surface"),
				bookcase: folderBookcaseUrl,
				cover: folderBookcaseCoverUrl,
				openTextureScale: 0.89,
				// Source: the only reachable Glime path uses landscape MODE_9
				// `FolderPage.J0()`. Its three 184dp Cell rows make a 552dp page
				// aligned to the bottom of the 614dp open panel. Its horizontal
				// scissor reaches the panel geometry edge, but that large-screen
				// composition is not portable: the exact 1536px package PNG has 27px
				// fully transparent padding on both sides. The user-verified phone
				// adaptation clips those sides to the asset's first/last nonzero-Alpha
				// columns so paging content cannot render outside the rounded panel.
				openContentClipInsets: {
					top: (614 - 3 * 184) / 614,
					right: 27 / 1536,
					bottom: 0,
					left: 27 / 1536,
				},
				// User-verified small-screen input fit, measured from this package's
				// 1536×1962 opened panel: row 27 is the first nonzero-Alpha pixel at
				// the horizontal center. Keep the larger child scissor inset above for
				// rendering, but protect the visible rounded top from outside-close.
				openInputTopInset: 27 / 1962,
			},
			pageDots: { fixed: dotFixedUrl, moving: dotMovingUrl, shadow: dotShadowUrl },
			systemBars: {
				// Source: phone `NavigationBar` composites the active package surface
				// over runtime `background.png`. No Launcher status surface is created:
				// Glime's reachable large-screen path omits it, and the reference
				// R2/DARWIN phone condition `HardwareAdaptation.a()` is false as well.
				navigation: backdropCompositeThemeSurface(navigationBarUrl),
			},
			trash: { body: trashUrl, shadow: trashShadowUrl },
			pageMotion: sharedAssets.pageMotion,
		},
		tokens: {
			// Source: transparent classification overrides Glime's true
			// `icon_light_shadow` flag; no package blend integer is present.
			icon: originalThemeIconPresentation("transparent", "archive-default"),
			unlock: {
				// Source: Glime arrays use background 0→100 and all-white Cell/Dock
				// channels for 9/16; missing 12/20 arrays take Constants' white fallback.
				backgroundInitialColor: [0, 0, 0],
				backgroundTargetColor: whiteRgb,
				// Source: the original transparent/large-screen path suppresses
				// CellRect[17]. The user-requested dormant textured phone branch keeps
				// the material-Cell inner shadow for a coherent comparison surface.
				cellShadow: pageBrickStyle === "textured" ? "inner-shadow" : "none",
				// Source: Glime shadow arrays are [0,0,0,38] normally and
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
				// Transparent themes force effect 0; keep the original type-total
				// defaults from RotateIcon, SplitIcon, GatherIcon, RotatePage and Louver.
				rotateIconBackgroundTone: 0.5,
				splitIconBackgroundTone: 0.7,
				gatherIconBackgroundTone: 0.7,
				rotatePageBackgroundTone: 0.6,
				louverBackgroundTone: 0.5,
			},
			cellLabel: glimeAppTextStyle,
			folderChildLabel: glimeAppTextStyle,
			folderTitle: glimeFolderTitleTextStyle,
		},
	};
}

export const glimeLauncherThemeDefinition = {
	create: createGlimeLauncherTheme,
	defaultPreferences: {
		// Source: `CellGaussianPart.b(int)` returns `trans.png` whenever large-screen
		// mode is active, while `Constants.isTransWallpaperBlur` is forced true.
		// These are the reachable 8.5.3 Glime defaults adapted to phone geometry.
		blurWallpaper: true,
		pageBrickStyle: "clear",
	},
	displayName: GLIME_LAUNCHER_THEME_NAME,
	id: GLIME_LAUNCHER_THEME_ID,
	supportsPageBrickStyleSelection: true,
} as const;
