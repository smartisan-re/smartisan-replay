import { describe, expect, it } from "vitest";
import {
	createTransparentThemeRegistry,
	defaultLauncherAppearance,
	effectivePageEffect,
	resolveLauncherAppearance,
	transparentAppearance,
	transparentThemeRegistry,
} from "./appearance";
import { launcherThemeAssetUrls, themeSurfaceForegroundUrl } from "./contract";
import {
	DEFAULT_LAUNCHER_THEME_ID,
	createLauncherThemeRegistry,
	launcherThemeRegistry,
} from "./registry";

function resolvedTransparentTheme() {
	const theme = resolveLauncherAppearance(transparentAppearance(), "dark");
	if (theme.appearanceMode !== "transparent") throw new Error("Expected transparent theme");
	return theme;
}

describe("launcher appearance resolution", () => {
	it("keeps material themes in the material registry", () => {
		const selection = defaultLauncherAppearance();
		expect(selection).toEqual({ mode: "material", themeId: DEFAULT_LAUNCHER_THEME_ID });
		expect(resolveLauncherAppearance(selection)).toBe(launcherThemeRegistry.defaultTheme);
		expect(() =>
			createLauncherThemeRegistry(
				[resolveLauncherAppearance(transparentAppearance())],
				DEFAULT_LAUNCHER_THEME_ID,
			),
		).toThrow("Material theme registry cannot contain smartisan_theme_trans");
	});

	it("keeps the transparent appearance category selectable through its own theme registry", () => {
		expect(transparentThemeRegistry.themes).toEqual([
			{
				displayName: "透明",
				id: "smartisan_theme_trans",
				supportsPageBrickStyleSelection: true,
			},
			{
				displayName: "半明冰",
				id: "smartisan_theme_glime",
				supportsPageBrickStyleSelection: true,
			},
		]);
		expect(transparentThemeRegistry.supportsPageBrickStyleSelection("smartisan_theme_trans")).toBe(
			true,
		);
		expect(transparentThemeRegistry.supportsPageBrickStyleSelection("smartisan_theme_glime")).toBe(
			true,
		);
		expect(transparentThemeRegistry.defaultPreferences("smartisan_theme_trans")).toEqual({
			blurWallpaper: false,
			pageBrickStyle: "clear",
		});
		expect(transparentThemeRegistry.defaultPreferences("smartisan_theme_glime")).toEqual({
			blurWallpaper: true,
			pageBrickStyle: "clear",
		});
		expect(transparentAppearance()).toMatchObject({
			blurWallpaper: false,
			mode: "transparent",
			pageBrickStyle: "clear",
			themeId: "smartisan_theme_trans",
		});
	});

	it("forces the original default page effect only while transparent", () => {
		expect(effectivePageEffect(transparentAppearance(), "rotate-page")).toBe("default");
		expect(effectivePageEffect(defaultLauncherAppearance(), "rotate-page")).toBe("rotate-page");
	});

	it("resolves blur and light variants without changing static input assets", () => {
		const selection = transparentAppearance({
			blurWallpaper: true,
			wallpaper: "wallpaper.jpg",
		});
		const dark = resolveLauncherAppearance(selection, "dark");
		const light = resolveLauncherAppearance(selection, "light");

		expect(dark.id).toBe("smartisan_theme_trans");
		expect(dark.assets.background).toMatchObject({
			kind: "wallpaper",
			mapping: "stretch-full-image",
			scene: { kind: "gaussian", blur: { radius: 10, downsample: 6, passes: 3 } },
			surface: { kind: "scene" },
		});
		expect(dark.tokens.cellLabel).toMatchObject({
			fill: 0xffffff,
			alpha: 0xcc / 0xff,
			fontWeight: "700",
		});
		expect(light.tokens.cellLabel).toMatchObject({
			fill: 0x000000,
			alpha: 0x9e / 0xff,
			fontWeight: "700",
		});
		expect(dark.tokens.folderChildLabel).toEqual({
			fill: 0x262638,
			alpha: 0x9a / 0xff,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		});
		expect(light.tokens.folderChildLabel).toEqual(dark.tokens.folderChildLabel);
		expect(dark.tokens.folderTitle.fontWeight).toBe("400");
		expect(dark.tokens.unlock.cellShadow).toBe("none");
		expect(light.tokens.unlock.cellShadow).toBe("none");
		expect(dark.tokens.unlock.cellShadowInitialColor).toEqual([0, 0, 0, 0.38]);
		expect(light.tokens.unlock.cellShadowInitialColor).toEqual([0, 0, 0, 0.16]);
		expect(launcherThemeAssetUrls(dark, dark.modes[20])).toEqual(
			launcherThemeAssetUrls(light, light.modes[20]),
		);
		expect(launcherThemeAssetUrls(dark, dark.modes[20])).toContain("wallpaper.jpg");
	});

	it("keeps tone-dependent factory assets in the final resolved contract", () => {
		const base = resolvedTransparentTheme();
		const registry = createTransparentThemeRegistry(
			[
				{
					defaultPreferences: { blurWallpaper: false, pageBrickStyle: "clear" },
					displayName: "透明",
					id: "smartisan_theme_trans",
					supportsPageBrickStyleSelection: true,
					create(options) {
						return {
							...base,
							assets: {
								...base.assets,
								trash: {
									...base.assets.trash,
									body: `trash-${options.contentTone}.png`,
								},
							},
						};
					},
				},
			],
			"smartisan_theme_trans",
		);
		const options = {
			blurWallpaper: false,
			pageBrickStyle: "textured",
			wallpaper: "wallpaper.jpg",
		} as const;
		const dark = registry.resolve("smartisan_theme_trans", { ...options, contentTone: "dark" });
		const light = registry.resolve("smartisan_theme_trans", { ...options, contentTone: "light" });

		expect(launcherThemeAssetUrls(dark, dark.modes[12])).toContain("trash-dark.png");
		expect(launcherThemeAssetUrls(light, light.modes[12])).toContain("trash-light.png");
	});

	it("validates every theme produced by a transparent factory", () => {
		const base = resolvedTransparentTheme();
		const registry = createTransparentThemeRegistry(
			[
				{
					defaultPreferences: { blurWallpaper: false, pageBrickStyle: "clear" },
					displayName: "透明",
					id: "smartisan_theme_trans",
					supportsPageBrickStyleSelection: true,
					create() {
						return {
							...base,
							modes: {
								...base.modes,
								9: { ...base.modes[9], pageBricks: base.modes[9].pageBricks.slice(1) },
							},
						};
					},
				},
			],
			"smartisan_theme_trans",
		);

		expect(() =>
			registry.resolve("smartisan_theme_trans", {
				blurWallpaper: false,
				contentTone: "dark",
				pageBrickStyle: "textured",
				wallpaper: "wallpaper.jpg",
			}),
		).toThrow("must provide 9 page bricks");
	});

	it("keeps raw wallpaper as both scene and surface when blur is disabled", () => {
		const appearance = resolveLauncherAppearance(
			transparentAppearance({ blurWallpaper: false }),
			"dark",
		);
		expect(appearance.assets.background).toMatchObject({
			scene: { kind: "source" },
			surface: { kind: "scene" },
		});
	});

	it("keeps the textured and fully clear Trans Cell branches internally coherent", () => {
		const textured = resolveLauncherAppearance(
			transparentAppearance({ pageBrickStyle: "textured" }),
			"dark",
		);
		const clear = resolveLauncherAppearance(
			transparentAppearance({ pageBrickStyle: "clear" }),
			"dark",
		);

		expect(textured.appearanceMode).toBe("transparent");
		expect(textured.interaction).toEqual({
			detachedBrick: "follow-cell",
			dragBackdrop: "live-local-gaussian",
			pressFeedback: { kind: "cell-shade" },
			slotMotionPresentation: "textured",
		});
		expect(clear.interaction).toEqual({
			detachedBrick: "page-only",
			dragBackdrop: "none",
			pressFeedback: { kind: "content-tint", multiplier: 0.7 },
			slotMotionPresentation: "transparent",
		});
		expect(textured.tokens.unlock.cellShadow).toBe("inner-shadow");
		expect(clear.tokens.unlock.cellShadow).toBe("none");
		expect(textured.assets.systemBars.status).toBeUndefined();
		expect(textured.assets.systemBars.navigation).toMatchObject({
			kind: "backdrop-composite",
			coverage: "exact",
		});
		const expectedLiftGeometry = {
			9: { imageWidth: 468, imageHeight: 624, contentWidth: 360, contentHeight: 480 },
			12: { imageWidth: 468, imageHeight: 564, contentWidth: 360, contentHeight: 420 },
			16: { imageWidth: 374, imageHeight: 508, contentWidth: 270, contentHeight: 366 },
			20: { imageWidth: 376, imageHeight: 494, contentWidth: 270, contentHeight: 346 },
		} as const;

		for (const mode of [9, 12, 16, 20] as const) {
			expect(textured.modes[mode].pageBricks).toHaveLength(mode);
			expect(textured.modes[mode].sourceMode).toBe(mode);
			expect(
				textured.modes[mode].pageBricks.every(
					(surface) => surface.kind === "backdrop-composite" && surface.coverage === "exact",
				),
			).toBe(true);
			expect(clear.modes[mode].pageBricks.every(({ kind }) => kind === "texture")).toBe(true);
			expect(new Set(clear.modes[mode].pageBricks.map(themeSurfaceForegroundUrl)).size).toBe(1);
			expect(clear.modes[mode].dockBackground).toMatchObject({
				kind: "backdrop-composite",
				coverage: "exact",
			});
			expect(textured.modes[mode].cellLift).toMatchObject({
				shadow: {
					geometry: { source: "theme-assets", ...expectedLiftGeometry[mode] },
				},
			});
			expect(textured.modes[mode].cellLift?.overlay).toBeUndefined();
			expect(clear.modes[mode].cellLift).toBeUndefined();
		}
	});

	it("adapts Glime to every phone grid with complete clear and textured contracts", () => {
		const clearGlime = resolveLauncherAppearance(
			transparentAppearance({
				themeId: "smartisan_theme_glime",
				wallpaper: "phone-wallpaper.jpg",
			}),
			"light",
		);
		const texturedGlime = resolveLauncherAppearance(
			transparentAppearance({
				blurWallpaper: false,
				pageBrickStyle: "textured",
				themeId: "smartisan_theme_glime",
				wallpaper: "phone-wallpaper.jpg",
			}),
			"dark",
		);

		expect(clearGlime).toMatchObject({
			appearanceMode: "transparent",
			displayName: "半明冰",
			id: "smartisan_theme_glime",
			interaction: {
				detachedBrick: "page-only",
				dragBackdrop: "none",
				pressFeedback: { kind: "content-tint", multiplier: 0.7 },
				slotMotionPresentation: "transparent",
			},
		});
		expect(texturedGlime.interaction).toEqual({
			detachedBrick: "follow-cell",
			dragBackdrop: "live-local-gaussian",
			pressFeedback: { kind: "cell-shade" },
			slotMotionPresentation: "textured",
		});
		expect(clearGlime.assets.background).toMatchObject({
			kind: "wallpaper",
			mapping: "stretch-full-image",
			scene: { kind: "gaussian", blur: { radius: 10, downsample: 6, passes: 3 } },
			surface: { kind: "scene" },
			wallpaper: "phone-wallpaper.jpg",
		});
		expect(clearGlime.tokens.cellLabel).toMatchObject({
			alpha: 0xcc / 0xff,
			fill: 0xffffff,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, dx: 0, dy: 3 },
		});
		expect(clearGlime.tokens.folderChildLabel).toEqual(clearGlime.tokens.cellLabel);
		expect(clearGlime.tokens.folderTitle).toEqual({
			...clearGlime.tokens.cellLabel,
			fontWeight: "400",
		});
		expect(texturedGlime.tokens.cellLabel).toEqual(clearGlime.tokens.cellLabel);
		expect(clearGlime.tokens.unlock.cellShadow).toBe("none");
		expect(texturedGlime.tokens.unlock.cellShadow).toBe("inner-shadow");
		expect(clearGlime.tokens.unlock.cellShadowInitialColor).toEqual([0, 0, 0, 0.16]);
		expect(texturedGlime.tokens.unlock.cellShadowInitialColor).toEqual([0, 0, 0, 0.38]);
		expect(clearGlime.assets.systemBars.status).toBeUndefined();
		expect(clearGlime.assets.folder.bookcase).not.toBe(
			resolvedTransparentTheme().assets.folder.bookcase,
		);
		expect(clearGlime.assets.folder.openTextureScale).toBe(0.89);
		expect(clearGlime.assets.folder.openContentClipInsets).toEqual({
			top: (614 - 3 * 184) / 614,
			right: 27 / 1536,
			bottom: 0,
			left: 27 / 1536,
		});
		expect(clearGlime.assets.folder.openInputTopInset).toBe(27 / 1962);

		const expectedLiftGeometry = {
			9: { imageWidth: 468, imageHeight: 598, contentWidth: 360, contentHeight: 460 },
			12: { imageWidth: 348, imageHeight: 450, contentWidth: 312, contentHeight: 414 },
			16: { imageWidth: 374, imageHeight: 508, contentWidth: 270, contentHeight: 366 },
			20: { imageWidth: 374, imageHeight: 508, contentWidth: 270, contentHeight: 366 },
		} as const;

		for (const mode of [9, 12, 16, 20] as const) {
			expect(clearGlime.modes[mode].sourceMode).toBe(mode);
			expect(clearGlime.modes[mode].folderSourceMode).toBe(
				mode === 9 ? 12 : mode === 16 ? 20 : mode,
			);
			expect(clearGlime.modes[mode].pageBricks).toHaveLength(mode);
			expect(
				texturedGlime.modes[mode].pageBricks.every(
					(surface) => surface.kind === "backdrop-composite" && surface.coverage === "exact",
				),
			).toBe(true);
			expect(clearGlime.modes[mode].pageBricks.every(({ kind }) => kind === "texture")).toBe(true);
			expect(new Set(clearGlime.modes[mode].pageBricks.map(themeSurfaceForegroundUrl)).size).toBe(
				1,
			);
			expect(clearGlime.modes[mode].dockBackground).toMatchObject({
				kind: "backdrop-composite",
				coverage: "exact",
				foregroundRotation: "counter-clockwise-90",
			});
			expect(texturedGlime.modes[mode].cellLift).toMatchObject({
				shadow: {
					geometry: { source: "theme-assets", ...expectedLiftGeometry[mode] },
				},
			});
			expect(texturedGlime.modes[mode].cellLift?.overlay).toBeUndefined();
			expect(clearGlime.modes[mode].cellLift).toBeUndefined();
		}

		const clearUrls = launcherThemeAssetUrls(clearGlime, clearGlime.modes[20]);
		const texturedUrls = launcherThemeAssetUrls(texturedGlime, texturedGlime.modes[20]);
		expect(clearUrls).toContain("phone-wallpaper.jpg");
		expect(clearUrls).not.toContain(texturedGlime.modes[20].cellLift?.shadow.texture);
		expect(texturedUrls).toContain(texturedGlime.modes[20].cellLift?.shadow.texture);
		expect(clearUrls.some((url) => url.includes("page_bg"))).toBe(false);
		expect(texturedUrls.some((url) => url.includes("page_bg"))).toBe(false);
		expect(texturedUrls).not.toEqual(clearUrls);
	});
});
