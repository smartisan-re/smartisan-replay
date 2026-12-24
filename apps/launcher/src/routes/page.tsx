import { defineRoute } from "@sos/router";
import { isWebGLSupported } from "pixi.js";
import { createSignal, onCleanup, onMount, Show } from "solid-js";
import {
	createLauncherControls,
	createLauncherControlState,
	sensedIconShadowSimulationFromControls,
	type LauncherControlState,
	type LauncherControls,
} from "../devtools/launcherControls";
import type { LauncherApp } from "../domain/apps";
import type { AppSurfaceSlot } from "../render/appSurface";
import { DomAppSurfaceBackend } from "../render/domAppSurface";
import { LauncherScene } from "../render/LauncherScene";
import { LatestSceneMountCoordinator } from "../runtime/LatestSceneMountCoordinator";
import type { LauncherSemanticProjection } from "../semantic/launcherDomLayout";
import type { LauncherSemanticCommand } from "../semantic/launcherSemantic";
import { LauncherSemanticTree } from "../semantic/LauncherSemanticTree";
import { transparentAppearance } from "../theme/appearance";
import classes from "./page.module.scss";

function createPlaceholderAppSurfaceSlot(app: Readonly<LauncherApp>): AppSurfaceSlot {
	const element = document.createElement("section");
	element.className = classes.appSurface!;
	element.setAttribute("role", "region");
	element.setAttribute("aria-label", `${app.name} 应用`);
	return { appId: app.id, element };
}

export const route = defineRoute("/");

declare module "@sos/app-launcher/router.api.ts" {
	interface LauncherRouteRegistry {
		root: typeof route;
	}
}

export default function LauncherPage() {
	const [sceneHost, setSceneHost] = createSignal<HTMLElement>();
	const [appSurfaceHost, setAppSurfaceHost] = createSignal<HTMLElement>();
	const [controlsHost, setControlsHost] = createSignal<HTMLElement>();
	const [sceneError, setSceneError] = createSignal<string>();
	const controlState = createLauncherControlState();
	const [semanticProjection, setSemanticProjection] = createSignal<LauncherSemanticProjection>();
	const [showSemanticDom, setShowSemanticDom] = createSignal(controlState.showSemanticDom);
	let controls: LauncherControls | undefined;
	let sceneMounts: LatestSceneMountCoordinator<LauncherControlState, LauncherScene> | undefined;
	const dispatchSemanticCommand = (command: Readonly<LauncherSemanticCommand>) =>
		sceneMounts?.currentScene?.dispatchSemanticCommand(command) ?? false;

	onMount(() => {
		if (!isWebGLSupported()) {
			setSceneError("打开桌面需要 WebGL。请启用浏览器的硬件加速，或换用支持 WebGL 的浏览器。");
			return;
		}

		const host = sceneHost();
		const surfaceHost = appSurfaceHost();
		const container = controlsHost();
		if (!host || !surfaceHost || !container) return;

		sceneMounts = new LatestSceneMountCoordinator({
			host,
			createScene: (configuration) => {
				const appearance =
					configuration.appearanceMode === "transparent"
						? transparentAppearance({
								blurWallpaper: configuration.transparentWallpaperBlur,
								pageBrickStyle: configuration.transparentPageBricks ? "textured" : "clear",
								themeId: configuration.transparentTheme,
							})
						: { mode: "material" as const, themeId: configuration.materialTheme };
				let scene: LauncherScene;
				scene = new LauncherScene({
					appLaunch: {
						backend: new DomAppSurfaceBackend(surfaceHost),
						createSurfaceSlot: createPlaceholderAppSurfaceSlot,
						durationMs: configuration.appLaunchDurationMs,
					},
					appearance,
					pageEffect: configuration.pageEffect,
					renderResolution: configuration.renderResolution,
					gridMode: configuration.gridMode,
					showAppNames: !configuration.hideDesktopIconNames,
					sensedIconShadow: sensedIconShadowSimulationFromControls(configuration),
					onSensedIconShadowError: (error) => {
						console.error("Failed to prepare sensed icon shadows", error);
						controlState.sensedIconShadowEnabled = false;
						controls?.refresh();
						setSceneError("感知光影初始化失败，已自动关闭。");
					},
					onSemanticProjection: (projection) => {
						// A superseded async scene may finish work after its replacement was
						// requested; only the coordinator's active generation may publish DOM.
						if (sceneMounts?.currentScene === scene) setSemanticProjection(projection);
					},
				});
				return scene;
			},
			onMountError: (error) => {
				console.error("Failed to mount Launcher scene", error);
				setSemanticProjection();
				setSceneError("场景加载失败，请重新选择外观、主题或网格。");
			},
			onSceneMounted: () => setSceneError(),
		});

		controls = createLauncherControls(container, controlState, {
			onAppLaunchDurationChange: (durationMs) => {
				const currentScene = sceneMounts?.currentScene;
				if (currentScene) {
					currentScene.setAppLaunchDurationMs(durationMs);
					return;
				}
				void sceneMounts?.request({ ...controlState });
			},
			onAppNameVisibilityChange: (showAppNames) => {
				const currentScene = sceneMounts?.currentScene;
				if (currentScene) {
					currentScene.setShowAppNames(showAppNames);
					return;
				}
				void sceneMounts?.request({ ...controlState });
			},
			onReturnToDesktop: () => {
				sceneMounts?.currentScene?.requestDesktop();
			},
			onPageEffectChange: (effectId) => {
				const currentScene = sceneMounts?.currentScene;
				if (currentScene) {
					currentScene.setPageEffect(effectId);
					return;
				}
				void sceneMounts?.request({ ...controlState, pageEffect: effectId });
			},
			onSemanticDomVisibilityChange: setShowSemanticDom,
			onSensedIconShadowChange: (simulation) => {
				setSceneError();
				const currentScene = sceneMounts?.currentScene;
				if (currentScene) {
					currentScene.setSensedIconShadow(simulation);
					return;
				}
				void sceneMounts?.request({ ...controlState });
			},
			onSceneConfigurationChange: (configuration) => {
				setSemanticProjection();
				void sceneMounts?.request(configuration);
			},
		});
		void sceneMounts.request({ ...controlState });
	});

	onCleanup(() => {
		controls?.dispose();
		sceneMounts?.dispose();
	});

	return (
		<main class={classes.root} data-launcher-root>
			<div ref={setSceneHost} class={classes.scene} />
			<div ref={setAppSurfaceHost} class={classes.appSurfaceHost} hidden />
			<Show when={semanticProjection()}>
				{(projection) => (
					<LauncherSemanticTree
						projection={projection()}
						debugVisible={showSemanticDom()}
						onCommand={dispatchSemanticCommand}
					/>
				)}
			</Show>
			<div class={classes.devtools}>
				<aside ref={setControlsHost} class={classes.controls} aria-label="Launcher controls" />
				<Show when={sceneError()}>
					<p class={classes.sceneError} role="alert">
						{sceneError()}
					</p>
				</Show>
			</div>
		</main>
	);
}
