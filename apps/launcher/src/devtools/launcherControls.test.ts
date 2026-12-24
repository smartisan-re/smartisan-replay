// @vitest-environment happy-dom

import { describe, expect, it, vi } from "vitest";
import { DEFAULT_LAUNCHER_GRID_MODE, LAUNCHER_GRID_MODES } from "../layout/design";
import {
	DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID,
	LAUNCHER_RENDER_RESOLUTION_IDS,
} from "../layout/renderResolution";
import { transparentThemeRegistry } from "../theme/appearance";
import { launcherThemeRegistry } from "../theme/registry";
import {
	LAUNCHER_CONTROL_OPTIONS,
	createLauncherControls,
	createLauncherControlState,
	createTransparentThemeControlMemory,
	launcherControlModePresentation,
	sensedIconShadowSimulationFromControls,
} from "./launcherControls";

describe("launcher controls", () => {
	it("uses the scene defaults without reading URL state", () => {
		const state = createLauncherControlState({ getHours: () => 9, getMinutes: () => 30 });
		expect(state).toEqual({
			appLaunchDurationMs: 300,
			appearanceMode: "material",
			pageEffect: "default",
			materialTheme: launcherThemeRegistry.defaultTheme.id,
			transparentPageBricks: false,
			transparentTheme: transparentThemeRegistry.defaultTheme.id,
			transparentWallpaperBlur: false,
			renderResolution: DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID,
			gridMode: DEFAULT_LAUNCHER_GRID_MODE,
			hideDesktopIconNames: false,
			showSemanticDom: false,
			sensedIconShadowEnabled: false,
			sensedIconShadowWeather: "sunny",
			sensedIconShadowAmbientLux: 100,
			sensedIconShadowHour: 9.5,
			sensedIconShadowRotationX: -90,
			sensedIconShadowRotationY: 0,
			sensedIconShadowRotationZ: 0,
		});
		expect(sensedIconShadowSimulationFromControls(state)).toEqual({
			enabled: false,
			weather: "sunny",
			ambientLux: 100,
			hourOfDay: 9.5,
			deviceRotation: { x: -90, y: 0, z: 0 },
		});
	});

	it("offers both appearance modes, every material theme and every grid mode", () => {
		expect(LAUNCHER_CONTROL_OPTIONS.appearanceMode).toEqual({
			材质主题: "material",
			透明主题: "transparent",
		});
		expect(Object.entries(LAUNCHER_CONTROL_OPTIONS.materialTheme)).toEqual([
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
		expect(Object.values(LAUNCHER_CONTROL_OPTIONS.materialTheme)).toEqual(
			launcherThemeRegistry.themes.map(({ id }) => id),
		);
		expect(LAUNCHER_CONTROL_OPTIONS.transparentTheme).toEqual({
			透明: "smartisan_theme_trans",
			半明冰: "smartisan_theme_glime",
		});
		expect(LAUNCHER_CONTROL_OPTIONS.renderResolution).toEqual({
			"1080 × 2340": "1080x2340",
		});
		expect(Object.values(LAUNCHER_CONTROL_OPTIONS.renderResolution)).toEqual(
			LAUNCHER_RENDER_RESOLUTION_IDS,
		);
		expect(Object.values(LAUNCHER_CONTROL_OPTIONS.gridMode)).toEqual(LAUNCHER_GRID_MODES);
	});

	it("shows one enabled theme selector for the active appearance category", () => {
		expect(launcherControlModePresentation("material")).toEqual({
			materialThemeHidden: false,
			pageEffectDisabled: false,
			pageBricksHidden: true,
			transparentThemeHidden: true,
			wallpaperBlurHidden: true,
		});
		expect(launcherControlModePresentation("transparent")).toEqual({
			materialThemeHidden: true,
			pageEffectDisabled: true,
			pageBricksHidden: false,
			transparentThemeHidden: false,
			wallpaperBlurHidden: false,
		});
		expect(launcherControlModePresentation("transparent", "smartisan_theme_glime")).toEqual({
			materialThemeHidden: true,
			pageEffectDisabled: true,
			pageBricksHidden: false,
			transparentThemeHidden: false,
			wallpaperBlurHidden: false,
		});
	});

	it("uses each transparent theme's defaults and remembers its values independently", () => {
		const memory = createTransparentThemeControlMemory("smartisan_theme_trans", {
			pageBricks: false,
			wallpaperBlur: false,
		});

		expect(memory.select("smartisan_theme_glime")).toEqual({
			pageBricks: false,
			wallpaperBlur: true,
		});
		memory.update({ pageBricks: true, wallpaperBlur: false });
		expect(memory.select("smartisan_theme_trans")).toEqual({
			pageBricks: false,
			wallpaperBlur: false,
		});
		memory.update({ pageBricks: true, wallpaperBlur: true });
		expect(memory.select("smartisan_theme_glime")).toEqual({
			pageBricks: true,
			wallpaperBlur: false,
		});
	});

	it("does not expose page effects that have no runtime strategy", () => {
		expect(Object.entries(LAUNCHER_CONTROL_OPTIONS.pageEffect)).toEqual([
			["默认动画", "default"],
			["立体翻转", "rotate-page"],
			["百叶窗", "louver"],
			["切牌", "switch-card"],
			["图标翻转", "rotate-icon"],
			["图标拆开", "split-icon"],
			["图标聚合", "gather-icon"],
		]);
	});

	it("puts diagnostics before the final sensed-light and expanded flip sections", () => {
		const container = document.createElement("div");
		document.body.append(container);
		const onAppLaunchDurationChange = vi.fn();
		const onReturnToDesktop = vi.fn();
		const controls = createLauncherControls(container, createLauncherControlState(), {
			onAppLaunchDurationChange,
			onAppNameVisibilityChange: vi.fn(),
			onPageEffectChange: vi.fn(),
			onReturnToDesktop,
			onSceneConfigurationChange: vi.fn(),
			onSemanticDomVisibilityChange: vi.fn(),
			onSensedIconShadowChange: vi.fn(),
		});

		const returnButton = [...container.querySelectorAll("button")].find((button) =>
			button.textContent?.includes("回到桌面"),
		);
		const panelText = container.textContent ?? "";
		const expandedSectionTitles = [...container.querySelectorAll(".tp-fldv-expanded")].map(
			(folder) => folder.textContent ?? "",
		);
		expect(panelText.indexOf("显示语义 DOM")).toBeLessThan(panelText.indexOf("感知光影"));
		expect(panelText.indexOf("感知光影")).toBeLessThan(panelText.indexOf("翻转动画"));
		expect(panelText.indexOf("翻转动画")).toBeLessThan(panelText.indexOf("动画时间"));
		expect(panelText.indexOf("动画时间")).toBeLessThan(panelText.indexOf("回到桌面"));
		expect(expandedSectionTitles.some((title) => title.includes("感知光影"))).toBe(true);
		expect(expandedSectionTitles.some((title) => title.includes("翻转动画"))).toBe(true);
		expect(returnButton).toBeDefined();
		returnButton?.click();
		expect(onReturnToDesktop).toHaveBeenCalledOnce();

		controls.dispose();
		container.remove();
	});
});
