import { Pane } from "tweakpane";
import { ORIGINAL_APP_LAUNCH_DURATION_MS } from "../animation/appLaunchMotion";
import { PAGE_EFFECT_CATALOG, type PageEffectId } from "../animation/pageEffectCatalog";
import { pageMotionRegistry } from "../animation/pageMotionRegistry";
import {
	ORIGINAL_SENSED_ICON_SHADOW,
	createDefaultSensedIconShadowSimulation,
	type SensedIconShadowSimulation,
	type SensedIconShadowWeather,
} from "../animation/sensedIconShadow";
import {
	DEFAULT_LAUNCHER_GRID_MODE,
	LAUNCHER_GRID_MODES,
	type LauncherGridMode,
} from "../layout/design";
import {
	DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID,
	LAUNCHER_RENDER_RESOLUTION_PROFILES,
	type LauncherRenderResolutionId,
} from "../layout/renderResolution";
import { LAUNCHER_APPEARANCE_MODES, transparentThemeRegistry } from "../theme/appearance";
import type {
	LauncherAppearanceMode,
	MaterialThemeId,
	TransparentThemeId,
} from "../theme/contract";
import { launcherThemeRegistry } from "../theme/registry";

export interface LauncherControlState {
	appearanceMode: LauncherAppearanceMode;
	pageEffect: PageEffectId;
	materialTheme: MaterialThemeId;
	transparentTheme: TransparentThemeId;
	transparentPageBricks: boolean;
	transparentWallpaperBlur: boolean;
	renderResolution: LauncherRenderResolutionId;
	gridMode: LauncherGridMode;
	hideDesktopIconNames: boolean;
	showSemanticDom: boolean;
	appLaunchDurationMs: number;
	sensedIconShadowEnabled: boolean;
	sensedIconShadowWeather: SensedIconShadowWeather;
	sensedIconShadowAmbientLux: number;
	sensedIconShadowHour: number;
	sensedIconShadowRotationX: number;
	sensedIconShadowRotationY: number;
	sensedIconShadowRotationZ: number;
}

export interface LauncherControlEvents {
	onAppNameVisibilityChange(showAppNames: boolean): void;
	onAppLaunchDurationChange(durationMs: number): void;
	onReturnToDesktop(): void;
	onSemanticDomVisibilityChange(showSemanticDom: boolean): void;
	onPageEffectChange(effectId: PageEffectId): void;
	onSensedIconShadowChange(simulation: Readonly<SensedIconShadowSimulation>): void;
	onSceneConfigurationChange(configuration: Readonly<LauncherControlState>): void;
}

export interface LauncherControls {
	refresh(): void;
	dispose(): void;
}

export interface TransparentThemeControlValues {
	readonly pageBricks: boolean;
	readonly wallpaperBlur: boolean;
}

export interface TransparentThemeControlMemory {
	select(themeId: TransparentThemeId): TransparentThemeControlValues;
	update(values: TransparentThemeControlValues): void;
}

function optionsFromEntries<Value extends string | number>(
	entries: ReadonlyArray<readonly [label: string, value: Value]>,
) {
	return Object.fromEntries(entries) as Record<string, Value>;
}

const effectDefinitions = new Map(
	PAGE_EFFECT_CATALOG.map((definition) => [definition.id, definition]),
);

// Source: SettingsSmartisan `launcher_preview_layout.xml` uses
// `material_theme` / `transparent_theme`; zh-rCN strings are “材质主题” and “透明主题”.
const appearanceModeLabels: Readonly<Record<LauncherAppearanceMode, string>> = {
	material: "材质主题",
	transparent: "透明主题",
};

/**
 * Select values are derived from the same registries used by the scene rather
 * than duplicating ids in the developer UI. Effect names and original ids come
 * from `PAGE_EFFECT_CATALOG`; only strategies registered as implemented are
 * offered because `LauncherScene.setPageEffect()` intentionally rejects gaps.
 */
export const LAUNCHER_CONTROL_OPTIONS = {
	appearanceMode: optionsFromEntries(
		LAUNCHER_APPEARANCE_MODES.map((mode) => [appearanceModeLabels[mode], mode]),
	),
	pageEffect: optionsFromEntries(
		pageMotionRegistry.implementedEffects.map((effectId) => {
			const definition = effectDefinitions.get(effectId);
			if (!definition) throw new RangeError(`Missing page effect definition ${effectId}`);
			return [definition.name, effectId] as const;
		}),
	),
	materialTheme: optionsFromEntries(
		launcherThemeRegistry.themes.map((theme) => [theme.displayName, theme.id] as const),
	),
	transparentTheme: optionsFromEntries(
		transparentThemeRegistry.themes.map((theme) => [theme.displayName, theme.id] as const),
	),
	renderResolution: optionsFromEntries(
		LAUNCHER_RENDER_RESOLUTION_PROFILES.map(
			(profile) => [profile.displayName, profile.id] as const,
		),
	),
	gridMode: optionsFromEntries(LAUNCHER_GRID_MODES.map((mode) => [`${mode} 宫格`, mode] as const)),
	sensedIconShadowWeather: {
		晴: "sunny",
		其他天气: "other",
	} as const satisfies Record<string, SensedIconShadowWeather>,
} as const;

function transparentThemeControlDefaults(
	themeId: TransparentThemeId,
): TransparentThemeControlValues {
	const defaults = transparentThemeRegistry.defaultPreferences(themeId);
	return {
		pageBricks: defaults.pageBrickStyle === "textured",
		wallpaperBlur: defaults.blurWallpaper,
	};
}

/**
 * Keeps non-persistent control values independent for each transparent theme.
 * The active scalar bindings remain a simple scene snapshot; this memory is
 * owned only by the Tweakpane adapter and never leaks into rendering.
 */
export function createTransparentThemeControlMemory(
	initialTheme: TransparentThemeId,
	initialValues: TransparentThemeControlValues = transparentThemeControlDefaults(initialTheme),
): TransparentThemeControlMemory {
	let activeTheme = initialTheme;
	const values = new Map(
		transparentThemeRegistry.themes.map(({ id }) => [id, transparentThemeControlDefaults(id)]),
	);
	values.set(initialTheme, { ...initialValues });

	return {
		select(themeId) {
			activeTheme = themeId;
			return { ...(values.get(themeId) ?? transparentThemeControlDefaults(themeId)) };
		},
		update(nextValues) {
			values.set(activeTheme, { ...nextValues });
		},
	};
}

export function createLauncherControlState(
	now: Readonly<{ getHours(): number; getMinutes(): number }> = new Date(),
): LauncherControlState {
	const transparentTheme = transparentThemeRegistry.defaultTheme.id;
	const transparentDefaults = transparentThemeControlDefaults(transparentTheme);
	const sensedShadow = createDefaultSensedIconShadowSimulation(now);
	return {
		appearanceMode: "material",
		pageEffect: "default",
		materialTheme: launcherThemeRegistry.defaultTheme.id,
		transparentTheme,
		transparentPageBricks: transparentDefaults.pageBricks,
		transparentWallpaperBlur: transparentDefaults.wallpaperBlur,
		renderResolution: DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID,
		gridMode: DEFAULT_LAUNCHER_GRID_MODE,
		// Source: 8.5.3 `data/k.java` reads the System value with
		// `"true".equals(Settings.System.getString(...))`; missing means visible.
		hideDesktopIconNames: false,
		// Web-only diagnostics: semantics remain mounted when visually hidden.
		showSemanticDom: false,
		// Source: 3.7.5 WindowManager `SmartisanFlipAnimation.DURATION` at
		// Android's default transition-animation scale of 1.
		appLaunchDurationMs: ORIGINAL_APP_LAUNCH_DURATION_MS,
		sensedIconShadowEnabled: sensedShadow.enabled,
		sensedIconShadowWeather: sensedShadow.weather,
		sensedIconShadowAmbientLux: sensedShadow.ambientLux,
		sensedIconShadowHour: sensedShadow.hourOfDay,
		sensedIconShadowRotationX: sensedShadow.deviceRotation.x,
		sensedIconShadowRotationY: sensedShadow.deviceRotation.y,
		sensedIconShadowRotationZ: sensedShadow.deviceRotation.z,
	};
}

export function sensedIconShadowSimulationFromControls(
	state: Readonly<LauncherControlState>,
): SensedIconShadowSimulation {
	return {
		enabled: state.sensedIconShadowEnabled,
		weather: state.sensedIconShadowWeather,
		ambientLux: state.sensedIconShadowAmbientLux,
		hourOfDay: state.sensedIconShadowHour,
		deviceRotation: {
			x: state.sensedIconShadowRotationX,
			y: state.sensedIconShadowRotationY,
			z: state.sensedIconShadowRotationZ,
		},
	};
}

export function launcherControlModePresentation(
	mode: LauncherAppearanceMode,
	transparentTheme: TransparentThemeId = transparentThemeRegistry.defaultTheme.id,
) {
	const transparent = mode === "transparent";
	return {
		materialThemeHidden: transparent,
		pageEffectDisabled: transparent,
		pageBricksHidden:
			!transparent || !transparentThemeRegistry.supportsPageBrickStyleSelection(transparentTheme),
		transparentThemeHidden: !transparent,
		wallpaperBlurHidden: !transparent,
	} as const;
}

export function createLauncherControls(
	container: HTMLElement,
	state: LauncherControlState,
	events: LauncherControlEvents,
): LauncherControls {
	const transparentThemeMemory = createTransparentThemeControlMemory(state.transparentTheme, {
		pageBricks: state.transparentPageBricks,
		wallpaperBlur: state.transparentWallpaperBlur,
	});
	const pane = new Pane({
		container,
		title: "桌面控制",
		expanded: true,
	});
	const appearanceModeBinding = pane.addBinding(state, "appearanceMode", {
		label: "外观模式",
		options: LAUNCHER_CONTROL_OPTIONS.appearanceMode,
	});

	const emitSceneConfiguration = () => {
		events.onSceneConfigurationChange({ ...state });
	};

	const materialThemeBinding = pane
		.addBinding(state, "materialTheme", {
			label: "主题",
			options: LAUNCHER_CONTROL_OPTIONS.materialTheme,
		})
		.on("change", emitSceneConfiguration);
	const transparentThemeBinding = pane
		.addBinding(state, "transparentTheme", {
			label: "主题",
			options: LAUNCHER_CONTROL_OPTIONS.transparentTheme,
		})
		.on("change", ({ value }) => {
			const preferences = transparentThemeMemory.select(value);
			state.transparentPageBricks = preferences.pageBricks;
			state.transparentWallpaperBlur = preferences.wallpaperBlur;
			pageBricksBinding.refresh();
			blurBinding.refresh();
			syncModeBindings();
			emitSceneConfiguration();
		});
	const pageBricksBinding = pane
		.addBinding(state, "transparentPageBricks", { label: "显示页面砖块纹理" })
		.on("change", () => {
			transparentThemeMemory.update({
				pageBricks: state.transparentPageBricks,
				wallpaperBlur: state.transparentWallpaperBlur,
			});
			emitSceneConfiguration();
		});
	const blurBinding = pane
		.addBinding(state, "transparentWallpaperBlur", { label: "壁纸整体模糊" })
		.on("change", () => {
			transparentThemeMemory.update({
				pageBricks: state.transparentPageBricks,
				wallpaperBlur: state.transparentWallpaperBlur,
			});
			emitSceneConfiguration();
		});
	pane
		.addBinding(state, "renderResolution", {
			label: "渲染分辨率",
			options: LAUNCHER_CONTROL_OPTIONS.renderResolution,
		})
		.on("change", emitSceneConfiguration);
	pane
		.addBinding(state, "gridMode", {
			label: "网格",
			options: LAUNCHER_CONTROL_OPTIONS.gridMode,
		})
		.on("change", emitSceneConfiguration);
	pane
		.addBinding(state, "hideDesktopIconNames", { label: "隐藏桌面图标名称" })
		.on("change", ({ value }) => events.onAppNameVisibilityChange(!value));
	// Page motion remains an independent runtime strategy. Sensed-light simulation
	// follows it; Web-only diagnostics and launch inspection remain at the end.
	const pageEffectBinding = pane
		.addBinding(state, "pageEffect", {
			label: "翻页动画",
			options: LAUNCHER_CONTROL_OPTIONS.pageEffect,
		})
		.on("change", ({ value }) => events.onPageEffectChange(value));
	pane
		.addBinding(state, "showSemanticDom", { label: "显示语义 DOM" })
		.on("change", ({ value }) => events.onSemanticDomVisibilityChange(value));
	const sensedShadowFolder = pane.addFolder({ title: "感知光影", expanded: true });
	const emitSensedIconShadow = () => {
		events.onSensedIconShadowChange(sensedIconShadowSimulationFromControls(state));
	};
	sensedShadowFolder
		.addBinding(state, "sensedIconShadowEnabled", { label: "启用" })
		.on("change", () => {
			syncSensedShadowBindings();
			emitSensedIconShadow();
		});
	const sensedShadowBindings = [
		sensedShadowFolder
			.addBinding(state, "sensedIconShadowWeather", {
				label: "天气",
				options: LAUNCHER_CONTROL_OPTIONS.sensedIconShadowWeather,
			})
			.on("change", emitSensedIconShadow),
		sensedShadowFolder
			.addBinding(state, "sensedIconShadowAmbientLux", {
				label: "环境光 (lux)",
				min: ORIGINAL_SENSED_ICON_SHADOW.minimumLux,
				max: ORIGINAL_SENSED_ICON_SHADOW.maximumLux,
				step: 100,
			})
			.on("change", emitSensedIconShadow),
		sensedShadowFolder
			.addBinding(state, "sensedIconShadowHour", {
				label: "时间",
				// `m0.a(hour, minute)` maps every value outside this interval to noon,
				// so the simulator exposes only the source's distinct solar states.
				min: ORIGINAL_SENSED_ICON_SHADOW.activeHourStart,
				max: ORIGINAL_SENSED_ICON_SHADOW.activeHourEnd,
				step: 0.25,
			})
			.on("change", emitSensedIconShadow),
		sensedShadowFolder
			.addBinding(state, "sensedIconShadowRotationX", {
				label: "姿态 X (°)",
				min: -180,
				max: 180,
				step: 1,
			})
			.on("change", emitSensedIconShadow),
		sensedShadowFolder
			.addBinding(state, "sensedIconShadowRotationY", {
				label: "姿态 Y (°)",
				min: -180,
				max: 180,
				step: 1,
			})
			.on("change", emitSensedIconShadow),
		sensedShadowFolder
			.addBinding(state, "sensedIconShadowRotationZ", {
				label: "姿态 Z (°)",
				min: -180,
				max: 180,
				step: 1,
			})
			.on("change", emitSensedIconShadow),
	];
	const syncSensedShadowBindings = () => {
		for (const binding of sensedShadowBindings) {
			binding.disabled = !state.sensedIconShadowEnabled;
		}
	};
	syncSensedShadowBindings();
	const appLaunchFolder = pane.addFolder({ title: "翻转动画", expanded: true });
	appLaunchFolder
		.addBinding(state, "appLaunchDurationMs", {
			label: "动画时间 (ms)",
			// Runtime domain invariant, not an original visual parameter: duration
			// is finite and non-negative. The UI imposes no artificial maximum.
			min: 0,
		})
		.on("change", ({ value }) => events.onAppLaunchDurationChange(value));
	appLaunchFolder.addButton({ title: "回到桌面" }).on("click", () => events.onReturnToDesktop());

	const syncModeBindings = () => {
		const presentation = launcherControlModePresentation(
			state.appearanceMode,
			state.transparentTheme,
		);
		pageEffectBinding.disabled = presentation.pageEffectDisabled;
		materialThemeBinding.hidden = presentation.materialThemeHidden;
		pageBricksBinding.hidden = presentation.pageBricksHidden;
		transparentThemeBinding.hidden = presentation.transparentThemeHidden;
		blurBinding.hidden = presentation.wallpaperBlurHidden;
	};

	appearanceModeBinding.on("change", () => {
		syncModeBindings();
		emitSceneConfiguration();
	});
	syncModeBindings();

	return {
		refresh: () => {
			syncSensedShadowBindings();
			syncModeBindings();
			pane.refresh();
		},
		dispose: () => pane.dispose(),
	};
}
