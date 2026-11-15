import {
	LAUNCHER_ICON_FAMILIES,
	LAUNCHER_ICON_FAMILY_FALLBACKS,
	type LauncherIconFamily,
	type LauncherIconFamilyFallback,
} from "../domain/icons";
import {
	LAUNCHER_GRID_MODES,
	folderOpenInputBounds,
	type CellLiftShadowGeometry,
	type LauncherGridMode,
} from "../layout/design";

export const MATERIAL_THEME_IDS = [
	"smartisan_theme_black",
	"smartisan_theme_light_blue",
	"smartisan_theme_aero",
	"smartisan_theme_mist",
	"smartisan_theme_grid",
	"smartisan_theme_leaf",
	"smartisan_theme_lake",
	"smartisan_theme_bamboo",
	"smartisan_theme_raven",
	"smartisan_theme_dark_gray",
	"smartisan_theme_deep_blue",
	"smartisan_theme_light_gold",
	"smartisan_theme_wine_red",
	"smartisan_theme_blue_green",
	"smartisan_theme_indigo",
	"smartisan_theme_leather",
	"smartisan_theme_dark_wood",
	"smartisan_theme_light_wood",
	"smartisan_theme_strip",
	"smartisan_theme_red",
	"smartisan_theme_orange",
	"smartisan_theme_yellow",
	"smartisan_theme_green",
	"smartisan_theme_cyan",
	"smartisan_theme_blue",
	"smartisan_theme_purple",
	"smartisan_theme_clay",
	"smartisan_theme_fibre",
	"LiteraryWhite",
	"LiteraryBrown",
	"LiteraryRed",
	"LiteraryPink",
	"LiteraryYellow",
	"LiteraryGreen",
	"LiteraryCyan",
	"LiteraryPurple",
] as const;

export const TRANSPARENT_THEME_IDS = ["smartisan_theme_trans", "smartisan_theme_glime"] as const;

export type MaterialThemeId = (typeof MATERIAL_THEME_IDS)[number];
export type TransparentThemeId = (typeof TRANSPARENT_THEME_IDS)[number];
export type LauncherAppearanceMode = "material" | "transparent";
export type ThemeToneVariant = "dark" | "light";
export type SlotMotionPresentationMode = "textured" | "transparent";
export type ThemeUnlockCellShadow = "inner-shadow" | "none";

export type FolderSurface = "dark" | "light" | "transparent";

export interface TextureThemeBackdrop {
	readonly kind: "texture";
	readonly texture: string;
}

export interface ThemeGaussianBlur {
	readonly radius: number;
	/** Source: non-large-screen MainView target is half-size divided by 3. */
	readonly downsample: 6;
	/** Source: GaussianBlurEffectMaterial runs three horizontal/vertical pairs. */
	readonly passes: 3;
}

export type WallpaperBackdropLayer =
	| { readonly kind: "source" }
	| { readonly kind: "gaussian"; readonly blur: ThemeGaussianBlur };

export type WallpaperSurfaceLayer = WallpaperBackdropLayer | { readonly kind: "scene" };

export interface WallpaperThemeBackdrop {
	readonly kind: "wallpaper";
	readonly wallpaper: string;
	/** Non-transparent Gaussian themes center-crop; transparent themes map the complete wallpaper. */
	readonly mapping: "center-cover" | "stretch-full-image";
	readonly scene: WallpaperBackdropLayer;
	readonly surface?: WallpaperSurfaceLayer;
	readonly tone:
		| Readonly<{
				kind: "adaptive-black";
				/** Source: `b0/b.java`: f² × 0.4 + 0.18, capped at 0.55. */
				base: 0.18;
				quadratic: 0.4;
				max: 0.55;
		  }>
		| Readonly<{ kind: "none" }>;
}

export type ThemeBackdropSpec = TextureThemeBackdrop | WallpaperThemeBackdrop;

export type ThemeBackdropReference =
	| TextureThemeBackdrop
	| { readonly kind: "theme-backdrop"; readonly output: "scene" | "surface" };

export type ThemeSurfaceCoverage = "exact" | "cell-overlap-4";
export type ThemeSurfaceForegroundRotation = "counter-clockwise-90";

export type ThemeSurfaceSpec =
	| {
			readonly kind: "texture";
			readonly foreground: string;
			readonly foregroundRotation?: ThemeSurfaceForegroundRotation;
	  }
	| {
			readonly kind: "backdrop-composite";
			readonly foreground: string;
			readonly foregroundRotation?: ThemeSurfaceForegroundRotation;
			readonly backdrop: "surface";
			readonly uvSpace: "screen";
			readonly coverage: ThemeSurfaceCoverage;
	  };

export type PageBrickSurfaces = readonly ThemeSurfaceSpec[];

export type ThemeRgb = readonly [red: number, green: number, blue: number];
export type ThemeRgba = readonly [red: number, green: number, blue: number, alpha: number];

export interface ThemeIconPresentation {
	readonly family: LauncherIconFamily;
	/** Policy for the current Web archive when the selected original family blob is absent. */
	readonly familyFallback: LauncherIconFamilyFallback;
	readonly blendColor: number;
}

/**
 * Source: `Constants.getIconBlendColor()` returns a package integer divided by
 * 256, or 0.5 when the package omits it. At 0.5 the original
 * `TextureBlendModularColorMaterial` formula is an identity transform.
 */
export function originalThemeIconPresentation(
	family: LauncherIconFamily,
	familyFallback: LauncherIconFamilyFallback,
	resourceValue = 0x80,
): ThemeIconPresentation {
	if (!Number.isInteger(resourceValue) || resourceValue < 0 || resourceValue > 0x100) {
		throw new RangeError("Theme icon blend resource must be an integer within [0, 256]");
	}
	return { family, familyFallback, blendColor: resourceValue / 0x100 };
}

export interface ThemeUnlockModeTokens {
	readonly cellInitialColors: readonly ThemeRgb[];
	readonly dockInitialColor: ThemeRgb;
}

export interface CellLiftAssets {
	readonly shadow: Readonly<{
		readonly texture: string;
		readonly geometry: CellLiftShadowGeometry;
	}>;
	/** Original non-Gaussian `CellRect[18]`; Gaussian themes deliberately omit it. */
	readonly overlay?: string;
}

export interface FolderPreviewAssets {
	readonly twoByTwo: string;
	readonly threeByThree: string;
}

export interface LauncherThemeModeAssets {
	readonly mode: LauncherGridMode;
	/** Original brick/Dock texture directory; differs only for documented ROM gaps. */
	readonly sourceMode: LauncherGridMode;
	/** Original closed-folder directory; this ROM only supplies 12 and 20. */
	readonly folderSourceMode: LauncherGridMode;
	readonly dockBackground: ThemeSurfaceSpec;
	readonly folderPreviews: FolderPreviewAssets;
	readonly pageBricks: PageBrickSurfaces;
	/** Resolved lifted-Cell surfaces; absent for a fully clear/page-owned Cell branch. */
	readonly cellLift?: CellLiftAssets;
}

export interface ThemeTextShadow {
	readonly alpha: number;
	readonly blur: number;
	readonly color: number;
	readonly dx: number;
	readonly dy: number;
}

export interface ThemeTextStyle {
	readonly fill: number;
	readonly alpha?: number;
	/** Fully resolved original typeface style; renderers must not invent a fallback. */
	readonly fontWeight: "400" | "700";
	readonly shadow: ThemeTextShadow;
}

export type ThemePressFeedback =
	| Readonly<{ kind: "cell-shade" }>
	| Readonly<{ kind: "content-tint"; multiplier: 0.7 }>;

export interface LauncherThemeInteraction {
	/** Whether a Cell detached from PageView batch rendering carries its page brick. */
	readonly detachedBrick: "follow-cell" | "page-only";
	readonly dragBackdrop: "none" | "live-local-gaussian";
	readonly pressFeedback: ThemePressFeedback;
	/** Selects the original textured or transparent MultiPageAnimation branch. */
	readonly slotMotionPresentation: SlotMotionPresentationMode;
}

export interface LauncherThemeTokens {
	readonly cellLabel: ThemeTextStyle;
	readonly folderChildLabel: ThemeTextStyle;
	readonly folderTitle: ThemeTextStyle;
	readonly icon: ThemeIconPresentation;
	readonly pageMotion: Readonly<{
		rotateIconBackgroundTone: number;
		splitIconBackgroundTone: number;
		gatherIconBackgroundTone: number;
		rotatePageBackgroundTone: number;
		louverBackgroundTone: number;
	}>;
	readonly unlock: Readonly<{
		backgroundInitialColor: ThemeRgb;
		backgroundTargetColor: ThemeRgb;
		/**
		 * Source: `CellOnPage` (`view/i0/h.java`) suppresses CellRect[17] when
		 * `Constants.isTransparentTheme || Constants.ENABLE_LARGE_SCREEN_MODE`.
		 */
		cellShadow: ThemeUnlockCellShadow;
		/** Original `shadow_init_color_for_unlock_animation` RGBA percentage array. */
		cellShadowInitialColor: ThemeRgba;
		modes: Readonly<Record<LauncherGridMode, ThemeUnlockModeTokens>>;
	}>;
}

export interface LauncherThemeAssets {
	readonly background: ThemeBackdropSpec;
	readonly appLaunch: {
		/**
		 * Source: `DrawCellToPrePareRenderTarget.drawSide()`. Non-Gaussian themes
		 * resolve the active package's `flip_anim_side.png`; Gaussian themes sample
		 * four edges from the resolved screen-space surface output instead.
		 */
		readonly side:
			| Readonly<{ kind: "texture"; texture: string }>
			| Readonly<{ kind: "surface-edges" }>;
	};
	readonly folder: {
		readonly backdrop: ThemeBackdropReference;
		readonly bookcase: string;
		readonly cover: string;
		/**
		 * Scales only the opened bookcase/cover textures inside the fixed phone
		 * folder geometry. Omitted means 1; currently reserved for the explicit
		 * Glime large-screen-resource-to-phone adaptation.
		 */
		readonly openTextureScale?: number;
		/**
		 * Insets of the stable child scissor as fractions of the rendered opened
		 * texture, after `openTextureScale`. Omitted preserves the original phone
		 * bookcase clip; this is reserved for documented cross-form-factor assets.
		 */
		readonly openContentClipInsets?: Readonly<{
			top: number;
			right: number;
			bottom: number;
			left: number;
		}>;
		/**
		 * Top edge of the stable input guard as a fraction of the rendered opened
		 * texture, after `openTextureScale`. It may only extend above the child
		 * scissor; left, right and bottom continue to use that scissor.
		 */
		readonly openInputTopInset?: number;
	};
	readonly pageDots: {
		readonly fixed: string;
		readonly moving: string;
		readonly shadow: string;
	};
	readonly pageMotion: {
		readonly rotateIconShadow: string;
		readonly foldShadow: string;
		readonly louverVerticalShadow: string;
		readonly bottomEdgeShadow: string;
		readonly topEdgeShadow: string;
	};
	readonly systemBars: {
		readonly navigation: ThemeSurfaceSpec;
		/** Undefined when the reference device lets Android SystemUI own this surface. */
		readonly status?: ThemeSurfaceSpec;
	};
	readonly trash: {
		readonly body: string;
		readonly shadow: string;
	};
}

export function themeBackdropAssetUrl(spec: Readonly<ThemeBackdropSpec>) {
	return spec.kind === "texture" ? spec.texture : spec.wallpaper;
}

export function themeSurfaceForegroundUrl(spec: Readonly<ThemeSurfaceSpec>) {
	return spec.foreground;
}

export function textureThemeBackdrop(texture: string): TextureThemeBackdrop {
	return { kind: "texture", texture };
}

export function textureThemeSurface(foreground: string): ThemeSurfaceSpec {
	return { kind: "texture", foreground };
}

export function themeBackdropReference(output: "scene" | "surface"): ThemeBackdropReference {
	return { kind: "theme-backdrop", output };
}

export function backdropCompositeThemeSurface(
	foreground: string,
	coverage: ThemeSurfaceCoverage = "exact",
	foregroundRotation?: ThemeSurfaceForegroundRotation,
): ThemeSurfaceSpec {
	return {
		kind: "backdrop-composite",
		foreground,
		...(foregroundRotation ? { foregroundRotation } : {}),
		backdrop: "surface",
		uvSpace: "screen",
		coverage,
	};
}

/**
 * Immutable render contract for one original Launcher theme package.
 *
 * Source: `com.smartisanos.launcher.theme.c` (`Theme`) carries the original
 * package/id/resources tuple, while `theme.d` (`ThemeManager`) swaps the active
 * AssetManager as one unit. Render modules therefore consume this resolved
 * contract and never branch on a theme id or read a mutable global theme.
 */
interface LauncherThemeDefinition {
	readonly displayName: string;
	readonly folderSurface: FolderSurface;
	readonly interaction: LauncherThemeInteraction;
	readonly originalPackageName: string;
	readonly assets: LauncherThemeAssets;
	readonly modes: Readonly<Record<LauncherGridMode, LauncherThemeModeAssets>>;
	readonly tokens: LauncherThemeTokens;
}

/** Keeps the source mode and id correlated at every downstream type boundary. */
export type LauncherTheme = LauncherThemeDefinition &
	(
		| Readonly<{ id: MaterialThemeId; appearanceMode: "material" }>
		| Readonly<{ id: TransparentThemeId; appearanceMode: "transparent" }>
	);

/**
 * Resolves the single projective backdrop policy for a complete page bundle.
 * PageMotionRenderer owns one mode-level mask, so mixed surface kinds or
 * coverage values are an invalid theme contract rather than a first-cell hint.
 */
export function pageBrickBackdropCoverage(
	pageBricks: Readonly<PageBrickSurfaces>,
): ThemeSurfaceCoverage | undefined {
	const first = pageBricks[0];
	if (!first) throw new RangeError("Page brick bundle must not be empty");
	for (const surface of pageBricks) {
		if (surface.kind !== first.kind) {
			throw new RangeError("Page brick bundle must use one surface kind");
		}
		if (
			first.kind === "backdrop-composite" &&
			surface.kind === "backdrop-composite" &&
			surface.coverage !== first.coverage
		) {
			throw new RangeError("Page brick bundle must use one backdrop coverage");
		}
	}
	return first.kind === "backdrop-composite" ? first.coverage : undefined;
}

function usesBackdropSurface(surface: Readonly<ThemeSurfaceSpec> | undefined) {
	return surface?.kind === "backdrop-composite";
}

/** Validates invariants shared by static material packages and tone-resolved factories. */
export function assertLauncherThemeContract(theme: Readonly<LauncherTheme>) {
	const usesLiveDragBackdrop = theme.interaction.dragBackdrop === "live-local-gaussian";
	if (
		theme.assets.appLaunch.side.kind === "surface-edges" &&
		(theme.assets.background.kind !== "wallpaper" || !theme.assets.background.surface)
	) {
		throw new RangeError(
			`Launcher theme ${theme.id} samples app-launch sides without a surface output`,
		);
	}
	if (
		theme.tokens.unlock.cellShadow !== "inner-shadow" &&
		theme.tokens.unlock.cellShadow !== "none"
	) {
		throw new RangeError(`Launcher theme ${theme.id} has invalid unlock Cell shadow presentation`);
	}
	if (
		theme.tokens.unlock.cellShadowInitialColor.length !== 4 ||
		theme.tokens.unlock.cellShadowInitialColor.some(
			(channel) => !Number.isFinite(channel) || channel < 0 || channel > 1,
		)
	) {
		throw new RangeError(`Launcher theme ${theme.id} has invalid unlock Cell shadow color`);
	}
	if (
		!LAUNCHER_ICON_FAMILIES.includes(theme.tokens.icon.family) ||
		!LAUNCHER_ICON_FAMILY_FALLBACKS.includes(theme.tokens.icon.familyFallback) ||
		!Number.isFinite(theme.tokens.icon.blendColor) ||
		theme.tokens.icon.blendColor < 0 ||
		theme.tokens.icon.blendColor > 1
	) {
		throw new RangeError(`Launcher theme ${theme.id} has invalid icon presentation`);
	}
	const openTextureScale = theme.assets.folder.openTextureScale ?? 1;
	if (!Number.isFinite(openTextureScale) || openTextureScale <= 0 || openTextureScale > 1) {
		throw new RangeError(
			`Launcher theme ${theme.id} folder openTextureScale must be within (0, 1]`,
		);
	}
	const openContentClipInsets = theme.assets.folder.openContentClipInsets;
	if (openContentClipInsets) {
		const { top, right, bottom, left } = openContentClipInsets;
		if (
			[top, right, bottom, left].some((value) => !Number.isFinite(value) || value < 0) ||
			left + right >= 1 ||
			top + bottom >= 1
		) {
			throw new RangeError(
				`Launcher theme ${theme.id} folder openContentClipInsets must leave a positive normalized rectangle`,
			);
		}
	}
	const openInputTopInset = theme.assets.folder.openInputTopInset;
	if (
		openInputTopInset !== undefined &&
		(!Number.isFinite(openInputTopInset) || openInputTopInset < 0 || openInputTopInset >= 1)
	) {
		throw new RangeError(
			`Launcher theme ${theme.id} folder openInputTopInset must be within [0, 1)`,
		);
	}
	if (openInputTopInset !== undefined) {
		try {
			folderOpenInputBounds(theme.assets.folder);
		} catch {
			throw new RangeError(
				`Launcher theme ${theme.id} folder openInputTopInset must not contract the resolved content boundary`,
			);
		}
	}
	if (usesLiveDragBackdrop && theme.interaction.detachedBrick !== "follow-cell") {
		throw new RangeError(
			`Launcher theme ${theme.id} live-local-gaussian requires detachedBrick follow-cell`,
		);
	}
	for (const mode of LAUNCHER_GRID_MODES) {
		const modeAssets = theme.modes[mode];
		if (!modeAssets || modeAssets.mode !== mode || modeAssets.pageBricks.length !== mode) {
			throw new RangeError(
				`Launcher theme ${theme.id} mode ${mode} must provide ${mode} page bricks`,
			);
		}
		if (!modeAssets.folderPreviews.twoByTwo || !modeAssets.folderPreviews.threeByThree) {
			throw new RangeError(
				`Launcher theme ${theme.id} mode ${mode} must provide both folder preview grids`,
			);
		}
		const backdropCoverage = pageBrickBackdropCoverage(modeAssets.pageBricks);
		if (usesLiveDragBackdrop && !backdropCoverage) {
			throw new RangeError(
				`Launcher theme ${theme.id} live-local-gaussian requires backdrop-composite page bricks in mode ${mode}`,
			);
		}
		const carriesDetachedBrick = theme.interaction.detachedBrick === "follow-cell";
		if (modeAssets.cellLift && !carriesDetachedBrick) {
			throw new RangeError(
				`Launcher theme ${theme.id} mode ${mode} cellLift requires detachedBrick follow-cell`,
			);
		}
		const liftGeometry = modeAssets.cellLift?.shadow.geometry;
		if (liftGeometry?.source === "theme-assets") {
			const dimensions = [
				liftGeometry.imageWidth,
				liftGeometry.imageHeight,
				liftGeometry.contentWidth,
				liftGeometry.contentHeight,
			];
			if (dimensions.some((value) => !Number.isFinite(value) || value <= 0)) {
				throw new RangeError(
					`Launcher theme ${theme.id} mode ${mode} theme-asset cellLift geometry must be positive`,
				);
			}
		}
		if (usesLiveDragBackdrop && modeAssets.cellLift?.overlay) {
			throw new RangeError(
				`Launcher theme ${theme.id} Gaussian mode ${mode} must not provide a cellLift overlay`,
			);
		}
		const unlockMode = theme.tokens.unlock.modes[mode];
		if (!unlockMode || unlockMode.cellInitialColors.length !== mode) {
			throw new RangeError(
				`Launcher theme ${theme.id} mode ${mode} must provide ${mode} unlock cell colors`,
			);
		}
	}

	const surfaces = [
		theme.assets.systemBars.status,
		theme.assets.systemBars.navigation,
		...LAUNCHER_GRID_MODES.flatMap((mode) => [
			theme.modes[mode].dockBackground,
			...theme.modes[mode].pageBricks,
		]),
	];
	const folderUsesSurface =
		theme.assets.folder.backdrop.kind === "theme-backdrop" &&
		theme.assets.folder.backdrop.output === "surface";
	if (surfaces.some(usesBackdropSurface) || folderUsesSurface) {
		if (theme.assets.background.kind !== "wallpaper" || !theme.assets.background.surface) {
			throw new RangeError(
				`Launcher theme ${theme.id} uses backdrop-composite surfaces without a surface output`,
			);
		}
	}
}

export function launcherThemeAssetUrls(
	theme: Readonly<LauncherTheme>,
	modeAssets: Readonly<LauncherThemeModeAssets>,
) {
	const { assets } = theme;
	const folderBackdrop =
		assets.folder.backdrop.kind === "texture" ? [assets.folder.backdrop.texture] : [];
	const status = assets.systemBars.status
		? [themeSurfaceForegroundUrl(assets.systemBars.status)]
		: [];
	const appLaunchSide =
		assets.appLaunch.side.kind === "texture" ? [assets.appLaunch.side.texture] : [];
	return [
		...new Set(
			[
				themeBackdropAssetUrl(assets.background),
				...appLaunchSide,
				themeSurfaceForegroundUrl(modeAssets.dockBackground),
				...modeAssets.pageBricks.map(themeSurfaceForegroundUrl),
				assets.pageDots.fixed,
				assets.pageDots.moving,
				assets.pageDots.shadow,
				modeAssets.folderPreviews.twoByTwo,
				modeAssets.folderPreviews.threeByThree,
				modeAssets.cellLift?.shadow.texture,
				modeAssets.cellLift?.overlay,
				...folderBackdrop,
				assets.folder.bookcase,
				assets.folder.cover,
				assets.pageMotion.rotateIconShadow,
				assets.pageMotion.foldShadow,
				assets.pageMotion.louverVerticalShadow,
				assets.pageMotion.topEdgeShadow,
				assets.pageMotion.bottomEdgeShadow,
				...status,
				themeSurfaceForegroundUrl(assets.systemBars.navigation),
				assets.trash.body,
				assets.trash.shadow,
			].filter((url): url is string => url !== undefined),
		),
	];
}
