import { describe, expect, it } from "vitest";
import {
	backdropCompositeThemeSurface,
	launcherThemeAssetUrls,
	pageBrickBackdropCoverage,
	themeBackdropAssetUrl,
	themeSurfaceForegroundUrl,
	textureThemeSurface,
	type LauncherTheme,
} from "./contract";
import {
	DEFAULT_LAUNCHER_THEME_ID,
	createLauncherThemeRegistry,
	launcherThemeRegistry,
} from "./registry";

describe("launcher theme registry", () => {
	it("keeps the requested material catalog as the registry's only order", () => {
		expect(DEFAULT_LAUNCHER_THEME_ID).toBe("smartisan_theme_light_blue");
		expect(launcherThemeRegistry.defaultTheme.id).toBe(DEFAULT_LAUNCHER_THEME_ID);
		expect(launcherThemeRegistry.themes.map(({ displayName, id }) => [displayName, id])).toEqual([
			["经典黑", "smartisan_theme_black"],
			["经典蓝", "smartisan_theme_light_blue"],
			["毛玻璃", "smartisan_theme_aero"],
			["白雾", "smartisan_theme_mist"],
			["格子", "smartisan_theme_grid"],
			["叶绿", "smartisan_theme_leaf"],
			["湖绿", "smartisan_theme_lake"],
			["竹青", "smartisan_theme_bamboo"],
			["鸦青", "smartisan_theme_raven"],
			["深灰", "smartisan_theme_dark_gray"],
			["深蓝", "smartisan_theme_deep_blue"],
			["浅金", "smartisan_theme_light_gold"],
			["酒红", "smartisan_theme_wine_red"],
			["蓝绿", "smartisan_theme_blue_green"],
			["靛蓝", "smartisan_theme_indigo"],
			["皮革", "smartisan_theme_leather"],
			["胡桃木", "smartisan_theme_dark_wood"],
			["桦木", "smartisan_theme_light_wood"],
			["灰岩", "smartisan_theme_strip"],
			["红色", "smartisan_theme_red"],
			["橙色", "smartisan_theme_orange"],
			["黄色", "smartisan_theme_yellow"],
			["绿色", "smartisan_theme_green"],
			["青色", "smartisan_theme_cyan"],
			["蓝色", "smartisan_theme_blue"],
			["紫色", "smartisan_theme_purple"],
			["褐色", "smartisan_theme_clay"],
			["浅灰", "smartisan_theme_fibre"],
			["遠州鼠", "LiteraryWhite"],
			["落栗", "LiteraryBrown"],
			["蘇芳", "LiteraryRed"],
			["石竹", "LiteraryPink"],
			["枯草", "LiteraryYellow"],
			["柳煤竹茶", "LiteraryGreen"],
			["錆青磁", "LiteraryCyan"],
			["鳩羽紫", "LiteraryPurple"],
		]);
		for (const theme of launcherThemeRegistry.themes) {
			expect(launcherThemeRegistry.resolve(theme.id)).toBe(theme);
		}
	});

	it.each([
		["smartisan_theme_black", [0, 0, 0.02, 0.27]],
		["smartisan_theme_light_blue", [0, 0.05, 0.15, 0.27]],
		["smartisan_theme_aero", [0, 0, 0, 0.38]],
		["smartisan_theme_mist", [0, 0, 0, 0.16]],
		["smartisan_theme_grid", [0, 0, 0, 0.38]],
		["smartisan_theme_leaf", [0, 0.05, 0.15, 0.27]],
		["smartisan_theme_lake", [0, 0.14, 0.16, 0.32]],
		["smartisan_theme_bamboo", [0, 0.14, 0.16, 0.32]],
		["smartisan_theme_raven", [0.1, 0.1, 0.11, 0.5]],
		["smartisan_theme_dark_gray", [0.1, 0.1, 0.11, 0.5]],
		["smartisan_theme_deep_blue", [0.1, 0.1, 0.11, 0.5]],
		["smartisan_theme_light_gold", [0.08, 0.06, 0, 0.18]],
		["smartisan_theme_wine_red", [0.06, 0, 0, 0.24]],
		["smartisan_theme_blue_green", [0, 0.05, 0.15, 0.27]],
		["smartisan_theme_indigo", [0.1, 0.1, 0.11, 0.5]],
		["smartisan_theme_leather", [0.16, 0.08, 0, 0.5]],
		["smartisan_theme_dark_wood", [0.16, 0.08, 0, 0.5]],
		["smartisan_theme_light_wood", [0.14, 0.09, 0, 0.32]],
		["smartisan_theme_strip", [0.1, 0.1, 0.11, 0.5]],
		["smartisan_theme_red", [0.14, 0, 0, 0.36]],
		["smartisan_theme_orange", [0.3, 0.15, 0.03, 0.38]],
		["smartisan_theme_yellow", [0.18, 0.16, 0, 0.32]],
		["smartisan_theme_green", [0.11, 0.16, 0, 0.3]],
		["smartisan_theme_cyan", [0, 0.14, 0.16, 0.32]],
		["smartisan_theme_blue", [0.03, 0, 0.2, 0.27]],
		["smartisan_theme_purple", [0.13, 0.05, 0.18, 0.27]],
		["smartisan_theme_clay", [0.28, 0.14, 0.04, 0.32]],
		["smartisan_theme_fibre", [0.15, 0.15, 0.16, 0.32]],
		["LiteraryWhite", [0.08, 0.06, 0, 0.18]],
		["LiteraryBrown", [0.07, 0.05, 0.03, 0.24]],
		["LiteraryRed", [0.06, 0, 0, 0.24]],
		["LiteraryPink", [0.14, 0.06, 0, 0.12]],
		["LiteraryYellow", [0.24, 0.15, 0, 0.18]],
		["LiteraryGreen", [0.06, 0.08, 0.03, 0.18]],
		["LiteraryCyan", [0, 0.06, 0.07, 0.18]],
		["LiteraryPurple", [0.04, 0, 0.06, 0.24]],
	] as const)("keeps %s's original unlock Cell shadow RGBA", (themeId, expected) => {
		const unlock = launcherThemeRegistry.resolve(themeId).tokens.unlock;
		expect(unlock.cellShadow).toBe("inner-shadow");
		expect(unlock.cellShadowInitialColor).toEqual(expected);
	});

	it("keeps the downloaded complete packs source-backed instead of inferring tokens from ids", () => {
		const packages = [
			["smartisan_theme_lake", "com.smartisanos.launcher.theme.lake", "light"],
			["smartisan_theme_dark_gray", "com.smartisanos.launcher.theme.darkgray", "dark"],
			["smartisan_theme_deep_blue", "com.smartisanos.launcher.theme.deepblue", "dark"],
			["smartisan_theme_light_gold", "com.smartisanos.launcher.theme.lightgold", "light"],
			["smartisan_theme_wine_red", "com.smartisanos.launcher.theme.winered", "dark"],
			["smartisan_theme_blue_green", "com.smartisanos.launcher.theme.bluegreen", "dark"],
			["smartisan_theme_indigo", "com.smartisanos.launcher.theme.indigo", "dark"],
			["smartisan_theme_leather", "com.smartisanos.launcher.theme.leather", "dark"],
			["smartisan_theme_dark_wood", "com.smartisanos.launcher.theme.darkwood", "dark"],
			["smartisan_theme_light_wood", "com.smartisanos.launcher.theme.lightwood", "light"],
			["smartisan_theme_strip", "com.smartisanos.launcher.theme.strip", "dark"],
			["smartisan_theme_red", "com.smartisanos.launcher.theme.red", "light"],
			["smartisan_theme_orange", "com.smartisanos.launcher.theme.orange", "dark"],
			["smartisan_theme_yellow", "com.smartisanos.launcher.theme.yellow", "light"],
			["smartisan_theme_green", "com.smartisanos.launcher.theme.green", "light"],
			["smartisan_theme_cyan", "com.smartisanos.launcher.theme.cyan", "light"],
			["smartisan_theme_blue", "com.smartisanos.launcher.theme.blue", "dark"],
			["smartisan_theme_purple", "com.smartisanos.launcher.theme.purple", "dark"],
			["smartisan_theme_clay", "com.smartisanos.launcher.theme.clay", "dark"],
			["smartisan_theme_fibre", "com.smartisanos.launcher.theme.fibre", "light"],
			["LiteraryWhite", "com.smartisanos.launcher.theme.LiteraryWhite", "light"],
			["LiteraryBrown", "com.smartisanos.launcher.theme.LiteraryBrown", "dark"],
			["LiteraryRed", "com.smartisanos.launcher.theme.LiteraryRed", "dark"],
			["LiteraryPink", "com.smartisanos.launcher.theme.LiteraryPink", "light"],
			["LiteraryYellow", "com.smartisanos.launcher.theme.LiteraryYellow", "light"],
			["LiteraryGreen", "com.smartisanos.launcher.theme.LiteraryGreen", "dark"],
			["LiteraryCyan", "com.smartisanos.launcher.theme.LiteraryCyan", "light"],
			["LiteraryPurple", "com.smartisanos.launcher.theme.LiteraryPurple", "dark"],
		] as const;

		for (const [id, originalPackageName, folderSurface] of packages) {
			const theme = launcherThemeRegistry.resolve(id);
			expect(theme.originalPackageName).toBe(originalPackageName);
			expect(theme.folderSurface).toBe(folderSurface);
			for (const mode of [9, 12, 16, 20] as const) {
				expect(theme.modes[mode].sourceMode).toBe(mode);
				expect(theme.modes[mode].pageBricks).toHaveLength(mode);
				expect(theme.modes[mode].cellLift).toMatchObject({
					shadow: { geometry: { source: "launcher-layout", family: "standard" } },
				});
				expect(theme.modes[mode].cellLift?.overlay).toBeDefined();
			}
		}

		const leather = launcherThemeRegistry.resolve("smartisan_theme_leather");
		expect(leather.tokens.unlock.modes[9].cellInitialColors[0]).toEqual([0.71, 0.65, 0.57]);
		expect(leather.tokens.unlock.modes[9].dockInitialColor).toEqual([0.58, 0.53, 0.46]);
		expect(leather.tokens.unlock.modes[20].dockInitialColor).toEqual([1, 1, 1]);

		const specialPageMotionTokens = {
			rotateIconBackgroundTone: 0.55,
			splitIconBackgroundTone: 0.8,
			gatherIconBackgroundTone: 0.8,
			rotatePageBackgroundTone: 0.65,
			louverBackgroundTone: 0.55,
		};
		for (const themeId of [
			"smartisan_theme_green",
			"smartisan_theme_cyan",
			"smartisan_theme_light_wood",
			"smartisan_theme_yellow",
		] as const) {
			expect(launcherThemeRegistry.resolve(themeId).tokens.pageMotion).toEqual(
				specialPageMotionTokens,
			);
		}

		expect(launcherThemeRegistry.resolve("smartisan_theme_cyan").tokens.icon.blendColor).toBe(
			0x9b / 0x100,
		);
		for (const themeId of ["smartisan_theme_blue", "smartisan_theme_purple"] as const) {
			expect(launcherThemeRegistry.resolve(themeId).tokens.icon.blendColor).toBe(0x94 / 0x100);
		}
		const clay = launcherThemeRegistry.resolve("smartisan_theme_clay");
		expect(clay.tokens.unlock.modes[9]).toMatchObject({
			cellInitialColors: expect.arrayContaining([[0.82, 0.71, 0.55]]),
			dockInitialColor: [0.58, 0.53, 0.46],
		});
		expect(clay.tokens.cellLabel.fill).toBe(0xf8f2ee);
		expect(clay.tokens.folderTitle.fill).toBe(0xffffff);
		expect(
			launcherThemeRegistry.resolve("smartisan_theme_fibre").tokens.unlock.modes[9],
		).toMatchObject({
			cellInitialColors: expect.arrayContaining([[0.71, 0.71, 0.73]]),
			dockInitialColor: [0.64, 0.64, 0.65],
		});
		for (const themeId of [
			"LiteraryWhite",
			"LiteraryBrown",
			"LiteraryRed",
			"LiteraryPink",
			"LiteraryYellow",
			"LiteraryGreen",
			"LiteraryCyan",
			"LiteraryPurple",
		] as const) {
			expect(launcherThemeRegistry.resolve(themeId).tokens.cellLabel.shadow.alpha).toBe(0);
		}
	});

	it("keeps Grid's downloaded package resources in the ordinary material contract", () => {
		const grid = launcherThemeRegistry.resolve("smartisan_theme_grid");

		expect(grid.originalPackageName).toBe("com.smartisanos.launcher.theme.grid");
		expect(grid.folderSurface).toBe("light");
		expect(grid.tokens.icon).toEqual({
			family: "light",
			familyFallback: "archive-default",
			blendColor: 0.5,
		});
		expect(grid.tokens.cellLabel).toEqual({
			fill: 0x000000,
			alpha: 0x66 / 0xff,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		});
		expect(grid.tokens.folderTitle).toEqual({
			fill: 0x000000,
			alpha: 0x66 / 0xff,
			fontWeight: "400",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		});
		expect(grid.tokens.unlock.backgroundInitialColor).toEqual([0, 0, 0]);
		expect(grid.tokens.unlock.backgroundTargetColor).toEqual([1, 1, 1]);
		if (grid.assets.folder.backdrop.kind !== "texture") {
			throw new Error("Grid folder backdrop must resolve to a texture");
		}
		for (const mode of [9, 12, 16, 20] as const) {
			expect(grid.modes[mode].sourceMode).toBe(mode);
			expect(grid.modes[mode].pageBricks).toHaveLength(mode);
			expect(grid.modes[mode].cellLift).toMatchObject({
				shadow: { geometry: { source: "launcher-layout", family: "standard" } },
			});
			expect(grid.modes[mode].cellLift?.overlay).toBeDefined();
			expect(grid.tokens.unlock.modes[mode].dockInitialColor).toEqual([1, 1, 1]);
		}
		const urls = launcherThemeAssetUrls(grid, grid.modes[20]);
		expect(urls).toContain(grid.assets.folder.backdrop.texture);
		expect(urls).toContain(grid.modes[20].cellLift?.overlay);
	});

	it("keeps the original phone typeface roles for every material theme", () => {
		for (const theme of launcherThemeRegistry.themes) {
			expect(theme.tokens.cellLabel.fontWeight, theme.id).toBe("700");
			expect(theme.tokens.folderChildLabel.fontWeight, theme.id).toBe("700");
			expect(theme.tokens.folderTitle.fontWeight, theme.id).toBe("400");
		}
	});

	it("uses the main Launcher folder-label fallback for every material package", () => {
		for (const theme of launcherThemeRegistry.themes) {
			expect(theme.tokens.folderChildLabel, theme.id).toEqual({
				fill: 0x262638,
				alpha: 0x9a / 0xff,
				fontWeight: "700",
				shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
			});
		}
	});

	it("keeps Bamboo's package resources and icon presentation in one theme contract", () => {
		const bamboo = launcherThemeRegistry.resolve("smartisan_theme_bamboo");

		expect(bamboo.originalPackageName).toBe("com.smartisanos.launcher.theme.bamboo");
		expect(bamboo.folderSurface).toBe("light");
		expect(bamboo.tokens.icon).toEqual({
			family: "light",
			familyFallback: "archive-default",
			blendColor: 0x9b / 0x100,
		});
		expect(bamboo.tokens.cellLabel).toMatchObject({
			fill: 0xffffff,
			alpha: 0xcc / 0xff,
			fontWeight: "700",
			shadow: { alpha: 0x10 / 0xff, blur: 1, dx: 0, dy: 2 },
		});
		expect(bamboo.tokens.folderChildLabel).toEqual({
			fill: 0x262638,
			alpha: 0x9a / 0xff,
			fontWeight: "700",
			shadow: { alpha: 0, blur: 1, color: 0x000000, dx: 0, dy: 3 },
		});
		expect(bamboo.tokens.folderTitle).toEqual({
			fill: 0xffffff,
			alpha: 0xcc / 0xff,
			fontWeight: "400",
			shadow: { alpha: 0x10 / 0xff, blur: 1, color: 0x000000, dx: 0, dy: 2 },
		});
		for (const mode of [9, 12, 16, 20] as const) {
			expect(bamboo.modes[mode].sourceMode).toBe(mode);
			expect(bamboo.modes[mode].pageBricks).toHaveLength(mode);
			expect(bamboo.modes[mode].cellLift?.overlay).toBeDefined();
		}
		expect(bamboo.tokens.unlock.backgroundInitialColor).toEqual([0.06, 0.22, 0.25]);
		expect(bamboo.tokens.unlock.modes[16].dockInitialColor).toEqual([0.78, 0.86, 0.86]);
		expect(bamboo.tokens.unlock.modes[20].dockInitialColor).toEqual([1, 1, 1]);
		expect(launcherThemeAssetUrls(bamboo, bamboo.modes[20])).toContain(
			bamboo.modes[20].cellLift?.overlay,
		);
	});

	it("keeps Leaf and Raven as complete source-backed material packs", () => {
		const leaf = launcherThemeRegistry.resolve("smartisan_theme_leaf");
		const raven = launcherThemeRegistry.resolve("smartisan_theme_raven");

		expect(leaf.originalPackageName).toBe("com.smartisanos.launcher.theme.leaf");
		expect(raven.originalPackageName).toBe("com.smartisanos.launcher.theme.raven");
		expect(leaf.folderSurface).toBe("dark");
		expect(raven.folderSurface).toBe("dark");
		expect(leaf.tokens.icon).toEqual({
			family: "dark",
			familyFallback: "archive-default",
			blendColor: 0.5,
		});
		expect(raven.tokens.icon).toEqual(leaf.tokens.icon);
		expect(leaf.tokens.unlock.backgroundInitialColor).toEqual([0.19, 0.24, 0.32]);
		expect(leaf.tokens.unlock.modes[16].dockInitialColor).toEqual([0.7, 0.76, 0.84]);
		expect(leaf.tokens.unlock.modes[20].dockInitialColor).toEqual([1, 1, 1]);
		expect(raven.tokens.unlock.backgroundInitialColor).toEqual([0.2, 0.2, 0.22]);
		expect(raven.tokens.unlock.modes[9].dockInitialColor).toEqual([1, 1, 1]);
		expect(leaf.tokens.cellLabel).toMatchObject({ fill: 0xffffff, fontWeight: "700" });
		expect(raven.tokens.cellLabel).toMatchObject({ fill: 0xe6e6e6, fontWeight: "700" });
		if (leaf.assets.folder.backdrop.kind !== "texture") {
			throw new Error("Leaf folder backdrop must resolve to a texture");
		}
		if (raven.assets.folder.backdrop.kind !== "texture") {
			throw new Error("Raven folder backdrop must resolve to a texture");
		}
		expect(leaf.assets.folder.backdrop.texture).not.toBe(raven.assets.folder.backdrop.texture);
		for (const theme of [leaf, raven]) {
			for (const mode of [9, 12, 16, 20] as const) {
				expect(theme.modes[mode].sourceMode).toBe(mode);
				expect(theme.modes[mode].pageBricks).toHaveLength(mode);
				expect(theme.modes[mode].cellLift).toMatchObject({
					shadow: { geometry: { source: "launcher-layout", family: "standard" } },
				});
				expect(theme.modes[mode].cellLift?.overlay).toBeDefined();
			}
		}
	});

	it("keeps package-owned assets separate while sharing Launcher-owned surfaces", () => {
		const black = launcherThemeRegistry.resolve("smartisan_theme_black");
		const blue = launcherThemeRegistry.resolve("smartisan_theme_light_blue");

		expect(themeBackdropAssetUrl(blue.assets.background)).not.toBe(
			themeBackdropAssetUrl(black.assets.background),
		);
		expect(themeSurfaceForegroundUrl(blue.modes[12].pageBricks[0]!)).not.toBe(
			themeSurfaceForegroundUrl(black.modes[12].pageBricks[0]!),
		);
		expect(blue.assets.folder.backdrop).not.toBe(black.assets.folder.backdrop);
		expect(blue.assets.folder.bookcase).toBe(black.assets.folder.bookcase);
		expect(blue.assets.folder.openInputTopInset).toBe(125 / 1356);
		expect(black.assets.folder.openInputTopInset).toBe(125 / 1356);
		expect(blue.assets.pageMotion.foldShadow).toBe(black.assets.pageMotion.foldShadow);
		expect(blue.assets.pageMotion.louverVerticalShadow).toBe(
			black.assets.pageMotion.louverVerticalShadow,
		);
		if (
			blue.assets.appLaunch.side.kind !== "texture" ||
			black.assets.appLaunch.side.kind !== "texture"
		) {
			throw new Error("Non-Gaussian themes must use package-owned launch sides");
		}
		expect(blue.assets.appLaunch.side.texture).not.toBe(black.assets.appLaunch.side.texture);
		if (blue.assets.folder.backdrop.kind !== "texture") {
			throw new Error("Classic Blue folder backdrop must be a texture");
		}
		expect(launcherThemeAssetUrls(blue, blue.modes[16])).toContain(
			blue.assets.folder.backdrop.texture,
		);
		expect(launcherThemeAssetUrls(blue, blue.modes[16])).toContain(
			blue.modes[16].cellLift?.overlay,
		);
		expect(launcherThemeAssetUrls(blue, blue.modes[16])).toContain(
			blue.assets.pageMotion.louverVerticalShadow,
		);
		expect(launcherThemeAssetUrls(blue, blue.modes[16])).toContain(
			blue.assets.appLaunch.side.texture,
		);
		expect(black.tokens.pageMotion.rotatePageBackgroundTone).toBe(0.6);
		expect(blue.tokens.pageMotion.rotatePageBackgroundTone).toBe(0.6);
		expect(black.tokens.pageMotion.splitIconBackgroundTone).toBe(0.7);
		expect(blue.tokens.pageMotion.splitIconBackgroundTone).toBe(0.7);
		expect(black.tokens.pageMotion.gatherIconBackgroundTone).toBe(0.7);
		expect(blue.tokens.pageMotion.gatherIconBackgroundTone).toBe(0.7);
		expect(black.tokens.pageMotion.louverBackgroundTone).toBe(0.5);
		expect(blue.tokens.pageMotion.louverBackgroundTone).toBe(0.5);
	});

	it("enumerates both original closed-folder preview families", () => {
		for (const theme of launcherThemeRegistry.themes) {
			for (const mode of [9, 12, 16, 20] as const) {
				const modeAssets = theme.modes[mode];
				const urls = launcherThemeAssetUrls(theme, modeAssets);

				expect(urls, `${theme.id}/${mode}`).toContain(modeAssets.folderPreviews.twoByTwo);
				expect(urls, `${theme.id}/${mode}`).toContain(modeAssets.folderPreviews.threeByThree);
			}
		}
	});

	it("declares Aero as a semantic Gaussian theme instead of an id-based render branch", () => {
		const aero = launcherThemeRegistry.resolve("smartisan_theme_aero");
		expect(aero.displayName).toBe("毛玻璃");
		expect(aero.assets.background).toMatchObject({
			kind: "wallpaper",
			mapping: "center-cover",
			scene: { kind: "source" },
			surface: { kind: "gaussian", blur: { radius: 20, downsample: 6, passes: 3 } },
			tone: { kind: "adaptive-black", base: 0.18, quadratic: 0.4, max: 0.55 },
		});
		expect(aero.assets.folder.backdrop).toEqual({
			kind: "theme-backdrop",
			output: "surface",
		});
		expect(aero.assets.appLaunch.side).toEqual({ kind: "surface-edges" });
		for (const mode of [9, 12, 16, 20] as const) {
			expect(aero.modes[mode].dockBackground.kind).toBe("backdrop-composite");
			expect(aero.modes[mode].pageBricks.every(({ kind }) => kind === "backdrop-composite")).toBe(
				true,
			);
			expect(aero.modes[mode].cellLift).toMatchObject({
				shadow: {
					geometry: { source: "launcher-layout", family: "standard" },
				},
			});
			expect(aero.modes[mode].cellLift?.overlay).toBeUndefined();
		}
		expect(pageBrickBackdropCoverage(aero.modes[20].pageBricks)).toBe("cell-overlap-4");
		const urls = launcherThemeAssetUrls(aero, aero.modes[20]);
		expect(urls).toContain(themeBackdropAssetUrl(aero.assets.background));
		expect(urls).toContain(themeSurfaceForegroundUrl(aero.modes[20].dockBackground));
		expect(urls).toContain(aero.modes[20].cellLift?.shadow.texture);
		expect(urls).toHaveLength(new Set(urls).size);
	});

	it("keeps Mist's legacy Gaussian protocol and mode compatibility inside its contract", () => {
		const mist = launcherThemeRegistry.resolve("smartisan_theme_mist");
		expect(mist).toMatchObject({
			displayName: "白雾",
			originalPackageName: "com.smartisanos.launcher.theme.mist",
			folderSurface: "light",
			interaction: {
				detachedBrick: "follow-cell",
				dragBackdrop: "live-local-gaussian",
				pressFeedback: { kind: "cell-shade" },
				slotMotionPresentation: "textured",
			},
			assets: {
				background: {
					kind: "wallpaper",
					mapping: "center-cover",
					scene: { kind: "source" },
					surface: {
						kind: "gaussian",
						blur: { radius: 20, downsample: 6, passes: 3 },
					},
					tone: { kind: "none" },
				},
				folder: { backdrop: { kind: "theme-backdrop", output: "surface" } },
			},
		});
		expect(mist.tokens.icon).toEqual({
			family: "light",
			familyFallback: "archive-default",
			blendColor: 0.5,
		});
		expect(mist.tokens.cellLabel).toMatchObject({
			fill: 0x000000,
			alpha: 0x66 / 0xff,
			fontWeight: "700",
			shadow: { alpha: 0 },
		});
		expect(mist.modes[9].sourceMode).toBe(9);
		expect(mist.modes[12].sourceMode).toBe(9);
		expect(mist.modes[16].sourceMode).toBe(16);
		expect(mist.modes[20].sourceMode).toBe(16);
		expect(mist.modes[12].pageBricks.slice(9)).toEqual(mist.modes[9].pageBricks.slice(6));
		expect(mist.modes[20].pageBricks.slice(16)).toEqual(mist.modes[16].pageBricks.slice(12));
		for (const mode of [9, 12, 16, 20] as const) {
			expect(pageBrickBackdropCoverage(mist.modes[mode].pageBricks)).toBe("exact");
			expect(mist.modes[mode].dockBackground.kind).toBe("backdrop-composite");
			expect(mist.modes[mode].cellLift?.overlay).toBeUndefined();
		}
		expect(mist.modes[20].dockBackground).toEqual(mist.modes[16].dockBackground);
		expect(mist.modes[20].cellLift).toEqual(mist.modes[16].cellLift);
	});

	it("validates projective backdrop coverage as a complete mode invariant", () => {
		const aero = launcherThemeRegistry.resolve("smartisan_theme_aero");
		const mismatchedCoverage = {
			...aero,
			modes: {
				...aero.modes,
				9: {
					...aero.modes[9],
					pageBricks: [
						backdropCompositeThemeSurface(
							themeSurfaceForegroundUrl(aero.modes[9].pageBricks[0]!),
							"exact",
						),
						...aero.modes[9].pageBricks.slice(1),
					],
				},
			},
		} as LauncherTheme;
		expect(() => createLauncherThemeRegistry([mismatchedCoverage], aero.id)).toThrow(
			"Page brick bundle must use one backdrop coverage",
		);

		const mixedSurfaceKinds = {
			...aero,
			modes: {
				...aero.modes,
				9: {
					...aero.modes[9],
					pageBricks: [
						textureThemeSurface(themeSurfaceForegroundUrl(aero.modes[9].pageBricks[0]!)),
						...aero.modes[9].pageBricks.slice(1),
					],
				},
			},
		} as LauncherTheme;
		expect(() => createLauncherThemeRegistry([mixedSurfaceKinds], aero.id)).toThrow(
			"Page brick bundle must use one surface kind",
		);
	});

	it("rejects live drag backdrops without compatible page surfaces and detached bricks", () => {
		const black = launcherThemeRegistry.resolve("smartisan_theme_black");
		const liveTextureTheme = {
			...black,
			interaction: { ...black.interaction, dragBackdrop: "live-local-gaussian" },
		} as LauncherTheme;
		expect(() => createLauncherThemeRegistry([liveTextureTheme], black.id)).toThrow(
			"live-local-gaussian requires backdrop-composite page bricks",
		);

		const aero = launcherThemeRegistry.resolve("smartisan_theme_aero");
		const detachedPageOnly = {
			...aero,
			interaction: { ...aero.interaction, detachedBrick: "page-only" },
		} as LauncherTheme;
		expect(() => createLauncherThemeRegistry([detachedPageOnly], aero.id)).toThrow(
			"live-local-gaussian requires detachedBrick follow-cell",
		);
	});

	it("rejects launch side sampling when a theme has no screen-space surface output", () => {
		const black = launcherThemeRegistry.resolve("smartisan_theme_black");
		const invalidSideSource = {
			...black,
			assets: {
				...black.assets,
				appLaunch: { side: { kind: "surface-edges" } },
			},
		} as LauncherTheme;

		expect(() => createLauncherThemeRegistry([invalidSideSource], black.id)).toThrow(
			"samples app-launch sides without a surface output",
		);
	});

	it("rejects lifted surfaces on page-owned Cells and overlays on Gaussian drag branches", () => {
		const black = launcherThemeRegistry.resolve("smartisan_theme_black");
		const pageOwned = {
			...black,
			interaction: { ...black.interaction, detachedBrick: "page-only" },
		} as LauncherTheme;
		expect(() => createLauncherThemeRegistry([pageOwned], black.id)).toThrow(
			"cellLift requires detachedBrick follow-cell",
		);

		const aero = launcherThemeRegistry.resolve("smartisan_theme_aero");
		const gaussianOverlay = {
			...aero,
			modes: {
				...aero.modes,
				9: {
					...aero.modes[9],
					cellLift: { ...aero.modes[9].cellLift!, overlay: "forbidden-overlay.png" },
				},
			},
		} as LauncherTheme;
		expect(() => createLauncherThemeRegistry([gaussianOverlay], aero.id)).toThrow(
			"must not provide a cellLift overlay",
		);

		const invalidAssetGeometry = {
			...black,
			modes: {
				...black.modes,
				9: {
					...black.modes[9],
					cellLift: {
						...black.modes[9].cellLift!,
						shadow: {
							...black.modes[9].cellLift!.shadow,
							geometry: {
								source: "theme-assets",
								imageWidth: 0,
								imageHeight: 450,
								contentWidth: 312,
								contentHeight: 414,
							},
						},
					},
				},
			},
		} as LauncherTheme;
		expect(() => createLauncherThemeRegistry([invalidAssetGeometry], black.id)).toThrow(
			"theme-asset cellLift geometry must be positive",
		);
	});

	it("rejects a theme folder clip that collapses its normalized content rectangle", () => {
		const black = launcherThemeRegistry.defaultTheme;
		const collapsedFolderClip = {
			...black,
			assets: {
				...black.assets,
				folder: {
					...black.assets.folder,
					openContentClipInsets: { top: 0, right: 0.5, bottom: 0, left: 0.5 },
				},
			},
		} as LauncherTheme;

		expect(() => createLauncherThemeRegistry([collapsedFolderClip], black.id)).toThrow(
			"openContentClipInsets must leave a positive normalized rectangle",
		);
	});

	it("rejects a folder input top that contracts the resolved content boundary", () => {
		const black = launcherThemeRegistry.defaultTheme;
		const invalidFolderInput = {
			...black,
			assets: {
				...black.assets,
				folder: { ...black.assets.folder, openInputTopInset: 0.5 },
			},
		} as LauncherTheme;

		expect(() => createLauncherThemeRegistry([invalidFolderInput], black.id)).toThrow(
			"openInputTopInset must not contract the resolved content boundary",
		);
	});

	it("rejects invalid unlock Cell shadow contracts", () => {
		const black = launcherThemeRegistry.defaultTheme;
		const invalidShadow = {
			...black,
			tokens: {
				...black.tokens,
				unlock: { ...black.tokens.unlock, cellShadowInitialColor: [0, 0, 0, 1.1] },
			},
		} as LauncherTheme;

		expect(() => createLauncherThemeRegistry([invalidShadow], black.id)).toThrow(
			"invalid unlock Cell shadow color",
		);

		const invalidPresentation = {
			...black,
			tokens: {
				...black.tokens,
				unlock: { ...black.tokens.unlock, cellShadow: "outer-shadow" },
			},
		} as unknown as LauncherTheme;

		expect(() => createLauncherThemeRegistry([invalidPresentation], black.id)).toThrow(
			"invalid unlock Cell shadow presentation",
		);
	});

	it("provides one capacity-checked bundle for every original grid mode", () => {
		for (const theme of launcherThemeRegistry.themes) {
			for (const mode of [9, 12, 16, 20] as const) {
				expect(theme.modes[mode].pageBricks).toHaveLength(mode);
				expect(theme.modes[mode].mode).toBe(mode);
				expect(theme.tokens.unlock.modes[mode].cellInitialColors).toHaveLength(mode);
				expect(theme.modes[mode].cellLift).toBeDefined();
			}
		}
		for (const mode of [9, 12, 16, 20] as const) {
			expect(
				launcherThemeRegistry.resolve("smartisan_theme_black").modes[mode].cellLift?.overlay,
			).toBeDefined();
			expect(
				launcherThemeRegistry.resolve("smartisan_theme_light_blue").modes[mode].cellLift?.overlay,
			).toBeDefined();
		}
		expect(launcherThemeRegistry.resolve("smartisan_theme_black").modes[9].sourceMode).toBe(12);
		expect(launcherThemeRegistry.resolve("smartisan_theme_black").modes[16].sourceMode).toBe(20);
		expect(launcherThemeRegistry.resolve("smartisan_theme_light_blue").modes[16].sourceMode).toBe(
			16,
		);
		expect(
			launcherThemeRegistry.resolve("smartisan_theme_light_blue").modes[16].folderSourceMode,
		).toBe(20);
		expect(
			launcherThemeRegistry.resolve("smartisan_theme_light_blue").tokens.unlock.modes[16]
				.dockInitialColor,
		).toEqual([0.7, 0.76, 0.84]);
		expect(
			launcherThemeRegistry.resolve("smartisan_theme_light_blue").tokens.unlock.modes[20]
				.dockInitialColor,
		).toEqual([1, 1, 1]);
	});

	it("rejects duplicate ids", () => {
		const theme = launcherThemeRegistry.defaultTheme;
		expect(() => createLauncherThemeRegistry([theme, theme], theme.id)).toThrow(
			"Duplicate launcher theme",
		);
	});

	it("rejects a missing default", () => {
		const theme = launcherThemeRegistry.resolve("smartisan_theme_light_blue");
		expect(() =>
			createLauncherThemeRegistry([theme] as readonly LauncherTheme[], "smartisan_theme_black"),
		).toThrow("Missing default launcher theme");
	});
});
