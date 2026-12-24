import wallpaperUrl from "../../../wallpapers/drawable-xxhdpi/smartisan_lockscreen_11.jpg?url";
import type { LauncherGridMode } from "../layout/design";
import {
	backdropCompositeThemeSurface,
	textureThemeSurface,
	type LauncherThemeInteraction,
	type PageBrickSurfaces,
	type ThemeToneVariant,
	type WallpaperThemeBackdrop,
} from "./contract";

export const TRANSPARENT_PAGE_BRICK_STYLES = ["textured", "clear"] as const;
export type TransparentPageBrickStyle = (typeof TRANSPARENT_PAGE_BRICK_STYLES)[number];

export interface TransparentThemeOptions {
	readonly blurWallpaper: boolean;
	readonly contentTone: ThemeToneVariant;
	readonly pageBrickStyle: TransparentPageBrickStyle;
	readonly wallpaper: string;
}

export type TransparentThemePreferences = Readonly<
	Pick<TransparentThemeOptions, "blurWallpaper" | "pageBrickStyle">
>;

/** Current non-persistent wallpaper selection; the ROM obtains this from WallpaperManager. */
export const DEFAULT_TRANSPARENT_WALLPAPER_URL = wallpaperUrl;

/**
 * Resolves the complete phone Cell interaction branch selected by a
 * transparent-category theme. Rendering code consumes this immutable protocol
 * and never needs to inspect the development-control value or theme id.
 */
export function createTransparentPageInteraction(
	pageBrickStyle: TransparentPageBrickStyle,
): LauncherThemeInteraction {
	const textured = pageBrickStyle === "textured";
	return {
		// Source: `CellGaussianPart.a(Camera)` draws local Gaussian nodes only for
		// the Gaussian Cell branch; fully transparent Cells stay in PageView.
		detachedBrick: textured ? "follow-cell" : "page-only",
		dragBackdrop: textured ? "live-local-gaussian" : "none",
		// Source: `CellAnimation.h()` uses CellRect[22] for a textured Cell and
		// delayed 0.7 icon/label modulation for the fully transparent branch.
		pressFeedback: textured ? { kind: "cell-shade" } : { kind: "content-tint", multiplier: 0.7 },
		// Source: `MultiPageAnimation` uses 0.88/0.7 for textured Cells and
		// collapses the fully transparent branch to 0.001 without tinting it.
		slotMotionPresentation: textured ? "textured" : "transparent",
	};
}

/**
 * Selects a complete mode's Cell surfaces without letting either concrete
 * transparent theme duplicate or partially mix the clear/textured protocol.
 */
export function createTransparentPageBrickSurfaces(
	mode: LauncherGridMode,
	pageBrickStyle: TransparentPageBrickStyle,
	clearTexture: string,
	texturedForeground: (oneBasedIndex: number) => string,
): PageBrickSurfaces {
	return Array.from({ length: mode }, (_, index) =>
		pageBrickStyle === "textured"
			? backdropCompositeThemeSurface(texturedForeground(index + 1))
			: // Source: `CellGaussianPart.b(int)` returns Launcher-owned `trans.png`
				// in large-screen mode and for the active transparent phone page.
				textureThemeSurface(clearTexture),
	);
}

/**
 * Shared small-screen transparent-theme wallpaper contract.
 *
 * Source: LauncherSmartisanNew `b0/b.a(theme, bitmap)` keeps the complete
 * WallpaperManager bitmap for every theme in `ThemeManager.g` (Trans and
 * Glime). `MainView.a(String,String)` only aliases runtime `background.png` to
 * its radius-10 result when the independent Settings Global switch
 * `original_launcher_wallpaper_blur_on` is enabled. Otherwise the scene and
 * every transparent surface use the mapped source directly.
 */
export function createTransparentThemeBackdrop(
	wallpaper: string,
	blurWallpaper: boolean,
): WallpaperThemeBackdrop {
	return {
		kind: "wallpaper",
		wallpaper,
		mapping: "stretch-full-image",
		scene: blurWallpaper
			? { kind: "gaussian", blur: { radius: 10, downsample: 6, passes: 3 } }
			: { kind: "source" },
		surface: { kind: "scene" },
		tone: { kind: "none" },
	};
}
