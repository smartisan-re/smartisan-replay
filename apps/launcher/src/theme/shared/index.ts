import type { LauncherGridMode } from "../../layout/design";
import {
	textureThemeBackdrop,
	textureThemeSurface,
	type FolderPreviewAssets,
	type FolderSurface,
	type LauncherTheme,
	type LauncherThemeTokens,
	type MaterialThemeId,
	type ThemeRgb,
	type ThemeTextStyle,
} from "../contract";
import transparentCellUrl from "./assets/cell/trans.png?url";
import folderBookcaseUrl from "./assets/folder/folder_open_3_3.png?url";
import folderBookcaseCoverUrl from "./assets/folder/folder_open_3_3_cover.png?url";
import folderPreview12DarkTwoByTwoUrl from "./assets/folder/mode/12/dark/folder_2_2.png?url";
import folderPreview12DarkThreeByThreeUrl from "./assets/folder/mode/12/dark/folder_3_3.png?url";
import folderPreview12LightTwoByTwoUrl from "./assets/folder/mode/12/light/folder_2_2.png?url";
import folderPreview12LightThreeByThreeUrl from "./assets/folder/mode/12/light/folder_3_3.png?url";
import folderPreview12TransparentTwoByTwoUrl from "./assets/folder/mode/12/transparent/folder_2_2.png?url";
import folderPreview12TransparentThreeByThreeUrl from "./assets/folder/mode/12/transparent/folder_3_3.png?url";
import folderPreview20DarkTwoByTwoUrl from "./assets/folder/mode/20/dark/folder_2_2.png?url";
import folderPreview20DarkThreeByThreeUrl from "./assets/folder/mode/20/dark/folder_3_3.png?url";
import folderPreview20LightTwoByTwoUrl from "./assets/folder/mode/20/light/folder_2_2.png?url";
import folderPreview20LightThreeByThreeUrl from "./assets/folder/mode/20/light/folder_3_3.png?url";
import folderPreview20TransparentTwoByTwoUrl from "./assets/folder/mode/20/transparent/folder_2_2.png?url";
import folderPreview20TransparentThreeByThreeUrl from "./assets/folder/mode/20/transparent/folder_3_3.png?url";
import pageLouverVerticalShadowUrl from "./assets/page-motion/page_scroll_louver_v.png?url";
import pageRotateIconShadowUrl from "./assets/page-motion/page_scroll_rotate_icon.png?url";
import pageFoldShadowUrl from "./assets/page-motion/page_scroll_rotate_page.png?url";
import pageBottomEdgeShadowUrl from "./assets/page-motion/page_scroll_shadow_bottom.png?url";
import pageTopEdgeShadowUrl from "./assets/page-motion/page_scroll_shadow_top.png?url";

const folderPreviewByMode = {
	12: {
		dark: {
			twoByTwo: folderPreview12DarkTwoByTwoUrl,
			threeByThree: folderPreview12DarkThreeByThreeUrl,
		},
		light: {
			twoByTwo: folderPreview12LightTwoByTwoUrl,
			threeByThree: folderPreview12LightThreeByThreeUrl,
		},
		transparent: {
			twoByTwo: folderPreview12TransparentTwoByTwoUrl,
			threeByThree: folderPreview12TransparentThreeByThreeUrl,
		},
	},
	20: {
		dark: {
			twoByTwo: folderPreview20DarkTwoByTwoUrl,
			threeByThree: folderPreview20DarkThreeByThreeUrl,
		},
		light: {
			twoByTwo: folderPreview20LightTwoByTwoUrl,
			threeByThree: folderPreview20LightThreeByThreeUrl,
		},
		transparent: {
			twoByTwo: folderPreview20TransparentTwoByTwoUrl,
			threeByThree: folderPreview20TransparentThreeByThreeUrl,
		},
	},
} satisfies Record<12 | 20, Record<FolderSurface, FolderPreviewAssets>>;

/**
 * Source: `ResourceValue.a(int, boolean, Constants.e)` selects closed-folder
 * textures from the active mode directory. This ROM only contains `/12` and
 * `/20`, so legacy 9/16 use the matching 3-column/4-column family rather than
 * a fabricated recolor or resize.
 */
export function sharedFolderPreview(folderSurface: FolderSurface, mode: LauncherGridMode) {
	const sourceMode = mode === 9 ? 12 : mode === 16 ? 20 : mode;
	return { sourceMode, assets: folderPreviewByMode[sourceMode][folderSurface] } as const;
}

/**
 * Source: the opened bookcase, its front cover, and page-effect shadows stay in
 * LauncherSmartisanNew's global `Textures/1080p` resources and are shared by
 * external theme APKs; they do not vary with the selected mode bundle.
 */
export function sharedThemeAssets() {
	return {
		folder: {
			bookcase: folderBookcaseUrl,
			cover: folderBookcaseCoverUrl,
			// User-verified input fit, measured from the package PNG: at the
			// horizontal center of the 1080×1356 opened bookcase, row 125 is the
			// first nonzero-Alpha material pixel. This only extends the close guard
			// above the original FolderPage child scissor; it does not change render
			// clipping or folder layout.
			openInputTopInset: 125 / 1356,
		},
		pageMotion: {
			rotateIconShadow: pageRotateIconShadowUrl,
			foldShadow: pageFoldShadowUrl,
			louverVerticalShadow: pageLouverVerticalShadowUrl,
			bottomEdgeShadow: pageBottomEdgeShadowUrl,
			topEdgeShadow: pageTopEdgeShadowUrl,
		},
	} as const;
}

/**
 * Source: LauncherSmartisanNew `Textures/1080p/trans.png` (5×5 RGBA, every
 * pixel transparent). `CellGaussianPart.b(int)` resolves this Launcher-owned
 * fallback when the active transparent page uses the fully clear Cell branch.
 */
export const sharedTransparentCellTexture = transparentCellUrl;

/**
 * Source: `Constants.initThemeRes()/initGaussianTheme()` falls back to the
 * main Launcher `app_name_color_in_folder=#9a262638` whenever a theme package
 * has no folder-label override. `view/d0.i()` then builds `d0.p` with the
 * active package's bold flag and a fully transparent shadow at radius 1,
 * dx 0, dy 3. Glime supplies its own override and does not consume this token.
 */
export const sharedFolderChildLabelStyle = {
	fill: 0x262638,
	alpha: 0x9a / 0xff,
	fontWeight: "700",
	shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
} as const satisfies ThemeTextStyle;

const whiteRgb = [1, 1, 1] as const satisfies ThemeRgb;

/**
 * Source: the downloaded material packages in this catalog define unlock
 * Cell/Dock arrays for 9 and 16 only. `Constants.initThemeRes()` leaves the
 * Launcher-owned 100% white defaults in place when the 12/20 identifiers are
 * absent; it does not stretch or reuse the 9/16 package arrays.
 */
export function completeMaterialUnlockModes(
	explicitCellColor: ThemeRgb,
	explicitDockColor: ThemeRgb = explicitCellColor,
): LauncherThemeTokens["unlock"]["modes"] {
	function modeTokens(mode: LauncherGridMode) {
		const explicit = mode === 9 || mode === 16;
		return {
			cellInitialColors: Array.from({ length: mode }, () =>
				explicit ? explicitCellColor : whiteRgb,
			),
			dockInitialColor: explicit ? explicitDockColor : whiteRgb,
		};
	}

	return { 9: modeTokens(9), 12: modeTokens(12), 16: modeTokens(16), 20: modeTokens(20) };
}

/** Source: default branches of the five recovered material page effects. */
export const defaultMaterialPageMotionTokens = {
	rotateIconBackgroundTone: 0.5,
	splitIconBackgroundTone: 0.7,
	gatherIconBackgroundTone: 0.7,
	rotatePageBackgroundTone: 0.6,
	louverBackgroundTone: 0.5,
} as const satisfies LauncherThemeTokens["pageMotion"];

/**
 * Source: all five recovered effects explicitly group
 * `smartisan_theme_light_wood` with green/cyan/yellow.
 */
export const greenCyanLightWoodYellowPageMotionTokens = {
	rotateIconBackgroundTone: 0.55,
	splitIconBackgroundTone: 0.8,
	gatherIconBackgroundTone: 0.8,
	rotatePageBackgroundTone: 0.65,
	louverBackgroundTone: 0.55,
} as const satisfies LauncherThemeTokens["pageMotion"];

export interface CompleteMaterialThemeDefinition {
	readonly id: MaterialThemeId;
	readonly displayName: string;
	readonly originalPackageName: string;
	readonly folderSurface: Exclude<FolderSurface, "transparent">;
	/** Theme-local eager URL glob rooted at `./assets`. Pixel data remains loaded per active mode. */
	readonly files: Readonly<Record<string, string>>;
	readonly tokens: LauncherThemeTokens;
}

/**
 * Builds the exact common contract used by complete non-Gaussian phone theme
 * APKs. Source: `ResourceValue.a(name, true)` resolves `backN`, `dock_back`
 * and the CellRect[16]/[18] lift pair from the active 9/12/16/20 directory;
 * `ResourceValue.path(ICON_SHOOTER_EDGE_ICON)` resolves the root-level
 * `flip_anim_side.png` through the same active package AssetManager. `Theme.g`
 * (`icon_light_shadow`) selects the shared Launcher Dark/Light closed-folder
 * family. Theme-specific resources and every visual token remain explicit
 * inputs, so this adapter does not infer presentation from an id.
 */
export function createCompleteMaterialTheme(
	definition: Readonly<CompleteMaterialThemeDefinition>,
): LauncherTheme {
	const sharedAssets = sharedThemeAssets();

	function file(name: string) {
		const value = definition.files[`./assets/${name}`];
		if (!value) throw new RangeError(`Missing ${definition.id} theme asset ${name}`);
		return value;
	}

	function modeFile(mode: LauncherGridMode, name: string) {
		return file(`mode/${mode}/${name}`);
	}

	function modeAssets(mode: LauncherGridMode) {
		const folder = sharedFolderPreview(definition.folderSurface, mode);
		return {
			mode,
			sourceMode: mode,
			folderSourceMode: folder.sourceMode,
			dockBackground: textureThemeSurface(modeFile(mode, "dock_back.png")),
			folderPreviews: folder.assets,
			pageBricks: Array.from({ length: mode }, (_, index) =>
				textureThemeSurface(modeFile(mode, `back${index + 1}.png`)),
			),
			cellLift: {
				shadow: {
					texture: modeFile(mode, "brick_up_shadow.png"),
					geometry: { source: "launcher-layout", family: "standard" },
				},
				overlay: modeFile(mode, "brick_up_overlay.png"),
			},
		} as const;
	}

	const modes = {
		9: modeAssets(9),
		12: modeAssets(12),
		16: modeAssets(16),
		20: modeAssets(20),
	} satisfies LauncherTheme["modes"];

	return {
		id: definition.id,
		appearanceMode: "material",
		displayName: definition.displayName,
		folderSurface: definition.folderSurface,
		interaction: {
			detachedBrick: "follow-cell",
			dragBackdrop: "none",
			pressFeedback: { kind: "cell-shade" },
			slotMotionPresentation: "textured",
		},
		originalPackageName: definition.originalPackageName,
		modes,
		assets: {
			background: textureThemeBackdrop(file("background.png")),
			appLaunch: {
				// Source: `ResourceValue.path("flip_anim_side.png")` resolves through
				// the active theme AssetManager rather than the main APK fallback.
				side: { kind: "texture", texture: file("flip_anim_side.png") },
			},
			folder: {
				...sharedAssets.folder,
				backdrop: textureThemeBackdrop(file("folder_open_background.jpg")),
			},
			pageDots: {
				fixed: file("dot_fix.png"),
				moving: file("dot_move.png"),
				shadow: file("dot_shadow.png"),
			},
			systemBars: {
				navigation: textureThemeSurface(file("navigation_bar.png")),
				status: textureThemeSurface(file("status_bar.png")),
			},
			trash: { body: file("trash.png"), shadow: file("trash_shadow.png") },
			pageMotion: sharedAssets.pageMotion,
		},
		tokens: definition.tokens,
	};
}
