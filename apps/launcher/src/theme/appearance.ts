import type { PageEffectId } from "../animation/pageEffectCatalog";
import {
	assertLauncherThemeContract,
	type LauncherTheme,
	type MaterialThemeId,
	type ThemeToneVariant,
	type TransparentThemeId,
} from "./contract";
import { DEFAULT_LAUNCHER_THEME_ID, launcherThemeRegistry } from "./registry";
import { glimeLauncherThemeDefinition } from "./smartisan_theme_glime";
import { transparentLauncherThemeDefinition } from "./smartisan_theme_trans";
import {
	DEFAULT_TRANSPARENT_WALLPAPER_URL,
	type TransparentPageBrickStyle,
	type TransparentThemePreferences,
	type TransparentThemeOptions,
} from "./transparent";

export const LAUNCHER_APPEARANCE_MODES = ["material", "transparent"] as const;

export type TransparentLauncherTheme = Extract<LauncherTheme, { appearanceMode: "transparent" }>;

export interface TransparentThemeDefinition {
	readonly id: TransparentThemeId;
	readonly displayName: string;
	readonly defaultPreferences: TransparentThemePreferences;
	/** True only for themes that implement both developer comparison branches. */
	readonly supportsPageBrickStyleSelection: boolean;
	create(options: Readonly<TransparentThemeOptions>): TransparentLauncherTheme;
}

export interface TransparentThemeSummary {
	readonly id: TransparentThemeId;
	readonly displayName: string;
	readonly supportsPageBrickStyleSelection: boolean;
}

export interface TransparentThemeRegistry {
	readonly defaultTheme: Readonly<TransparentThemeSummary>;
	readonly themes: ReadonlyArray<Readonly<TransparentThemeSummary>>;
	defaultPreferences(id: TransparentThemeId): TransparentThemePreferences;
	supportsPageBrickStyleSelection(id: TransparentThemeId): boolean;
	resolve(
		id: TransparentThemeId,
		options: Readonly<TransparentThemeOptions>,
	): TransparentLauncherTheme;
}

export function createTransparentThemeRegistry(
	definitions: readonly TransparentThemeDefinition[],
	defaultThemeId: TransparentThemeId,
): TransparentThemeRegistry {
	const byId = new Map<TransparentThemeId, TransparentThemeDefinition>();
	for (const definition of definitions) {
		if (byId.has(definition.id)) {
			throw new RangeError(`Duplicate transparent launcher theme ${definition.id}`);
		}
		byId.set(definition.id, definition);
	}
	const defaultDefinition = byId.get(defaultThemeId);
	if (!defaultDefinition) {
		throw new RangeError(`Missing default transparent launcher theme ${defaultThemeId}`);
	}
	const summary = (definition: TransparentThemeDefinition) => ({
		displayName: definition.displayName,
		id: definition.id,
		supportsPageBrickStyleSelection: definition.supportsPageBrickStyleSelection,
	});

	return {
		defaultTheme: summary(defaultDefinition),
		themes: [...byId.values()].map(summary),
		defaultPreferences(id) {
			const definition = byId.get(id);
			if (!definition) throw new RangeError(`Transparent launcher theme ${id} is not registered`);
			return { ...definition.defaultPreferences };
		},
		supportsPageBrickStyleSelection(id) {
			const definition = byId.get(id);
			if (!definition) throw new RangeError(`Transparent launcher theme ${id} is not registered`);
			return definition.supportsPageBrickStyleSelection;
		},
		resolve(id, options) {
			const definition = byId.get(id);
			if (!definition) throw new RangeError(`Transparent launcher theme ${id} is not registered`);
			const theme = definition.create(options);
			if (theme.id !== id || theme.appearanceMode !== "transparent") {
				throw new RangeError(`Transparent launcher theme factory returned ${theme.id}`);
			}
			assertLauncherThemeContract(theme);
			return theme;
		},
	};
}

export const transparentThemeRegistry = createTransparentThemeRegistry(
	[transparentLauncherThemeDefinition, glimeLauncherThemeDefinition],
	"smartisan_theme_trans",
);

export type LauncherAppearanceSelection =
	| Readonly<{
			mode: "material";
			themeId: MaterialThemeId;
	  }>
	| Readonly<{
			blurWallpaper: boolean;
			mode: "transparent";
			pageBrickStyle: TransparentPageBrickStyle;
			themeId: TransparentThemeId;
			wallpaper: string;
	  }>;

export interface TransparentAppearanceOptions {
	readonly blurWallpaper?: boolean;
	readonly pageBrickStyle?: TransparentPageBrickStyle;
	readonly themeId?: TransparentThemeId;
	readonly wallpaper?: string;
}

export function defaultLauncherAppearance(): LauncherAppearanceSelection {
	return { mode: "material", themeId: DEFAULT_LAUNCHER_THEME_ID };
}

export function resolveLauncherAppearance(
	selection: LauncherAppearanceSelection,
	contentTone: ThemeToneVariant = "dark",
) {
	if (selection.mode === "material") return launcherThemeRegistry.resolve(selection.themeId);
	return transparentThemeRegistry.resolve(selection.themeId, {
		blurWallpaper: selection.blurWallpaper,
		contentTone,
		pageBrickStyle: selection.pageBrickStyle,
		wallpaper: selection.wallpaper,
	});
}

export function effectivePageEffect(
	selection: LauncherAppearanceSelection,
	requested: PageEffectId,
): PageEffectId {
	// Source: `data/k.java` overwrites `Constants.SCROLL_ANIMATION_TYPE` with 0
	// whenever `Constants.isTransparentTheme` is true.
	return selection.mode === "transparent" ? "default" : requested;
}

export function transparentAppearance(
	options: Readonly<TransparentAppearanceOptions> = {},
): LauncherAppearanceSelection {
	const themeId = options.themeId ?? transparentThemeRegistry.defaultTheme.id;
	const defaults = transparentThemeRegistry.defaultPreferences(themeId);
	return {
		blurWallpaper: options.blurWallpaper ?? defaults.blurWallpaper,
		mode: "transparent",
		pageBrickStyle: options.pageBrickStyle ?? defaults.pageBrickStyle,
		themeId,
		wallpaper: options.wallpaper ?? DEFAULT_TRANSPARENT_WALLPAPER_URL,
	};
}
