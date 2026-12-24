import { Texture, type Container } from "pixi.js";
import { describe, expect, it, vi } from "vitest";
import type { AppLaunchFrame } from "../animation/appLaunch";
import type { AppLaunchSourceRect } from "../animation/appLaunchMotion";
import type { PageMotionFrame } from "../animation/pageMotion";
import type { LauncherApp, LauncherFolder } from "../domain/apps";
import { createFolderPagerForPages } from "../interaction/folderPager";
import { DEFAULT_DESKTOP_LAYOUT } from "../layout/design";
import { AppLaunchController } from "../runtime/AppLaunchController";
import { createLauncherActor } from "../state/pager";
import type { AppLaunchCaptureRequest } from "./appLaunchRenderer";
import type { AppSurfaceBackend, AppSurfaceSlot } from "./appSurface";
import { LauncherScene } from "./LauncherScene";
import { createSpatialNode, projectPlane, projectedQuadBounds } from "./spatial";

type AnimationCallback = (time: number) => boolean;

interface SceneAppLaunchInternals {
	appLaunchController: AppLaunchController;
	appLaunchRenderer?: {
		active: boolean;
		apply(frame: Readonly<AppLaunchFrame>): void;
		begin(request: Readonly<AppLaunchCaptureRequest>): void;
		clear(): void;
		setSource(source: Readonly<AppLaunchSourceRect>): void;
	};
	appLaunchCaptureRequest(): AppLaunchCaptureRequest;
	appLaunchSourceRect(): AppLaunchSourceRect;
	appLaunchPresentation?: {
		readonly surface: AppSurfaceSlot;
		readonly source: ReturnType<typeof sourceFor>;
		readonly sourceVisibility: { readonly content: boolean; readonly brick: boolean };
	};
	createAppSurfaceSlot(app: Readonly<LauncherApp>): AppSurfaceSlot;
	destroyed: boolean;
	requestAppOpen(source: ReturnType<typeof sourceFor>, nowMs: number): boolean;
	scheduler: {
		invalidate(): void;
		start(name: string, callback: AnimationCallback): void;
		stop(name: string): void;
	};
}

interface SceneAppLaunchCaptureInternals {
	appLaunchCaptureRequest(
		source: ReturnType<typeof sourceFor> & { readonly kind: "dock" | "page" },
	): AppLaunchCaptureRequest;
	appLaunchSourceRect(): AppLaunchSourceRect;
	backgroundRoot: Container;
	dockRoot: Container;
	modeAssets: {
		readonly pageBricks: readonly { readonly kind: string; readonly coverage?: string }[];
	};
	pagesViewport: Container;
	theme: {
		readonly assets: {
			readonly appLaunch: {
				readonly side:
					| Readonly<{ kind: "texture"; texture: string }>
					| Readonly<{ kind: "surface-edges" }>;
			};
		};
	};
	themeBackdropRenderer: {
		readonly sceneTexture: Texture;
		resolveOutput(output: "scene" | "surface"): Texture | undefined;
	};
}

interface SceneAppLaunchMotionInternals {
	actor: { getSnapshot(): { context: { pageOffset: number } } };
	appLaunchPageMotionSourceRect(
		source: ReturnType<typeof sourceFor>,
	): AppLaunchSourceRect | undefined;
	currentPageMotionFrame?: Readonly<PageMotionFrame>;
	layout: typeof DEFAULT_DESKTOP_LAYOUT;
	pageMotionSlots: readonly {
		readonly slotIndex: number;
		readonly center: Readonly<{ x: number; y: number }>;
		readonly size: Readonly<{ width: number; height: number }>;
	}[];
	pageMotionSurface: {
		readonly center: Readonly<{ x: number; y: number }>;
		readonly size: Readonly<{ width: number; height: number }>;
	};
}

function internals(scene: LauncherScene) {
	return scene as unknown as SceneAppLaunchInternals;
}

function captureInternals(scene: LauncherScene) {
	return scene as unknown as SceneAppLaunchCaptureInternals;
}

function motionInternals(scene: LauncherScene) {
	return scene as unknown as SceneAppLaunchMotionInternals;
}

function createHarness() {
	const animations = new Map<string, AnimationCallback>();
	const renderFrames: AppLaunchFrame[] = [];
	const captureRequest = {
		source: { x: 0, y: 0, width: 360, height: 420 },
		frontSources: [{} as Container],
		side: { kind: "texture", texture: Texture.EMPTY },
		shadowTexture: {} as Texture,
	} satisfies AppLaunchCaptureRequest;
	const renderSession = {
		active: false,
		apply: vi.fn((frame: Readonly<AppLaunchFrame>) => renderFrames.push(frame)),
		begin: vi.fn(() => {
			renderSession.active = true;
		}),
		clear: vi.fn(() => {
			renderSession.active = false;
		}),
		setSource: vi.fn(),
	};
	const mount = vi.fn();
	const unmount = vi.fn();
	const backend: AppSurfaceBackend = {
		mount,
		apply: vi.fn(),
		unmount,
		destroy: vi.fn(),
	};
	const controller = new AppLaunchController({
		backend,
		durationMs: 1_000,
	});
	const createAppSurfaceSlot = vi.fn(
		(app: Readonly<LauncherApp>): AppSurfaceSlot => ({
			appId: app.id,
			element: {} as HTMLElement,
		}),
	);
	const scene = Object.create(LauncherScene.prototype) as LauncherScene;
	Object.assign(internals(scene), {
		appLaunchController: controller,
		appLaunchRenderer: renderSession,
		appLaunchCaptureRequest: () => captureRequest,
		appLaunchSourceRect: () => ({ x: 0, y: 0, width: 360, height: 420 }),
		appLaunchPresentation: undefined,
		createAppSurfaceSlot,
		destroyed: false,
		scheduler: {
			invalidate: vi.fn(),
			start: (name: string, callback: AnimationCallback) => animations.set(name, callback),
			stop: (name: string) => animations.delete(name),
		},
	});
	return {
		animations,
		captureRequest,
		controller,
		createAppSurfaceSlot,
		mount,
		renderFrames,
		renderSession,
		scene,
		unmount,
	};
}

const notes: LauncherApp = { id: "notes", name: "便签", iconUrl: "notes.png" };
const weather: LauncherApp = { id: "weather", name: "天气", iconUrl: "weather.png" };
const tools: LauncherFolder = {
	kind: "folder",
	id: "tools",
	name: "工具",
	children: [notes],
};
const sourceFor = (
	item: LauncherApp,
	visibility: Readonly<{ content: boolean; brick: boolean }> = { content: true, brick: true },
	kind: "dock" | "folder-child" | "page" = "page",
) => ({
	kind,
	pageIndex: 0,
	slotIndex: 0,
	view: {
		item,
		container: { visible: visibility.content },
		brickContainer: { visible: visibility.brick },
	},
});

type SemanticDispatchCellView = ReturnType<typeof sourceFor>["view"];

interface SceneSemanticDispatchInternals {
	activePointerId?: number;
	actor: ReturnType<typeof createLauncherActor>;
	cellViews: readonly (readonly SemanticDispatchCellView[])[];
	dockCellViews: readonly SemanticDispatchCellView[];
	dockItems: readonly LauncherApp[];
	dragSession?: unknown;
	draggedView?: unknown;
	folderChildPages: readonly (readonly SemanticDispatchCellView[])[];
	folderPageSettleTarget?: number;
	folderSession?: {
		folder: LauncherFolder;
		phase: "opening" | "open" | "returning" | "closing";
		itemPages: readonly (readonly (LauncherApp | undefined)[])[];
		pager: ReturnType<typeof createFolderPagerForPages>;
	};
	initialized: boolean;
	pageItems: readonly (readonly (LauncherApp | undefined)[])[];
	pointerMode: "idle" | "candidate" | "paging" | "dragging";
	programmaticPageTarget?: number;
}

function semanticDispatchInternals(scene: LauncherScene) {
	return scene as unknown as SceneSemanticDispatchInternals;
}

function prepareSemanticDispatch(
	harness: ReturnType<typeof createHarness>,
	source: ReturnType<typeof sourceFor>,
) {
	const actor = createLauncherActor(1, DEFAULT_DESKTOP_LAYOUT.viewport.width);
	actor.start();
	actor.send({ type: "INTRO_FINISHED" });
	Object.assign(semanticDispatchInternals(harness.scene), {
		activePointerId: undefined,
		actor,
		cellViews: source.kind === "page" ? [[source.view]] : [[]],
		dockCellViews: source.kind === "dock" ? [source.view] : [],
		dockItems: source.kind === "dock" ? [source.view.item] : [],
		dragSession: undefined,
		draggedView: undefined,
		folderChildPages: source.kind === "folder-child" ? [[source.view]] : [],
		folderPageSettleTarget: undefined,
		folderSession:
			source.kind === "folder-child"
				? {
						folder: tools,
						phase: "open",
						itemPages: [[source.view.item]],
						pager: createFolderPagerForPages(1, DEFAULT_DESKTOP_LAYOUT.folder.pageStride),
					}
				: undefined,
		initialized: true,
		pageItems: source.kind === "page" ? [[source.view.item]] : [[]],
		pointerMode: "idle",
		programmaticPageTarget: undefined,
	});
	return actor;
}

describe("LauncherScene app-launch bridge", () => {
	it("routes semantic desktop, Dock and folder commands through the existing app lifecycle", () => {
		const desktop = createHarness();
		const desktopActor = prepareSemanticDispatch(desktop, sourceFor(notes));
		expect(
			desktop.scene.dispatchSemanticCommand({
				type: "open-app",
				scope: "desktop",
				appId: notes.id,
			}),
		).toBe(true);
		expect(desktop.controller.activeAppId).toBe(notes.id);
		expect(desktop.renderSession.begin).toHaveBeenCalledOnce();

		const dock = createHarness();
		const dockActor = prepareSemanticDispatch(dock, sourceFor(weather, undefined, "dock"));
		expect(
			dock.scene.dispatchSemanticCommand({
				type: "open-app",
				scope: "dock",
				appId: weather.id,
			}),
		).toBe(true);
		expect(dock.controller.activeAppId).toBe(weather.id);
		expect(dock.renderSession.begin).toHaveBeenCalledOnce();

		const folder = createHarness();
		const folderActor = prepareSemanticDispatch(
			folder,
			sourceFor(notes, undefined, "folder-child"),
		);
		expect(
			folder.scene.dispatchSemanticCommand({
				type: "open-app",
				scope: "folder",
				folderId: tools.id,
				appId: notes.id,
			}),
		).toBe(true);
		expect(folder.controller.activeAppId).toBe(notes.id);
		expect(folder.controller.activePresentationMode).toBe("direct");
		expect(folder.renderSession.begin).not.toHaveBeenCalled();
		desktopActor.stop();
		dockActor.stop();
		folderActor.stop();
	});

	it("resolves a closing Cell from the projective page frame instead of its hidden tree", () => {
		const scene = Object.create(LauncherScene.prototype) as LauncherScene;
		const pose = createSpatialNode({ x: 540, y: 1170, z: -180 });
		pose.rotation.y = Math.PI / 5;
		Object.assign(motionInternals(scene), {
			actor: { getSnapshot: () => ({ context: { pageOffset: 0 } }) },
			currentPageMotionFrame: {
				effectId: "rotate-page",
				camera: DEFAULT_DESKTOP_LAYOUT.camera,
				requirements: { pageProjection: "projective", slotProjection: "inherit-page" },
				pages: [
					{
						pageIndex: 0,
						source: "desktop-page",
						pose,
						visible: true,
						alpha: 1,
						renderOrder: 0,
					},
				],
				slots: [],
				slotBodies: [],
				auxiliaries: [],
			} satisfies PageMotionFrame,
			layout: DEFAULT_DESKTOP_LAYOUT,
			pageMotionSlots: [
				{
					slotIndex: 0,
					center: { x: 180, y: 330 },
					size: { width: 360, height: 420 },
				},
			],
			pageMotionSurface: {
				center: { x: 540, y: 1170 },
				size: { width: 1080, height: 2100 },
			},
		});

		const rect = motionInternals(scene).appLaunchPageMotionSourceRect(sourceFor(notes));
		expect(rect).toBeDefined();
		expect(rect!.x + rect!.width / 2).not.toBeCloseTo(180);
		expect(rect!.width).not.toBeCloseTo(360);
		expect(rect!.width).toBeGreaterThan(0);
		expect(rect!.height).toBeGreaterThan(0);
	});

	it("resolves a closing Cell from a per-slot projective frame", () => {
		const scene = Object.create(LauncherScene.prototype) as LauncherScene;
		const pose = createSpatialNode({ x: 320, y: 480, z: 35 });
		pose.rotation.y = -Math.PI / 7;
		const slot = {
			slotIndex: 0,
			center: { x: 180, y: 330 },
			size: { width: 360, height: 420 },
		};
		Object.assign(motionInternals(scene), {
			actor: { getSnapshot: () => ({ context: { pageOffset: 0 } }) },
			currentPageMotionFrame: {
				effectId: "louver",
				camera: DEFAULT_DESKTOP_LAYOUT.camera,
				requirements: { pageProjection: "affine", slotProjection: "projective" },
				pages: [],
				slots: [
					{
						pageIndex: 0,
						source: "desktop-page",
						slotIndex: 0,
						pose,
						visible: true,
						alpha: 1,
						renderOrder: 0,
					},
				],
				slotBodies: [],
				auxiliaries: [],
			} satisfies PageMotionFrame,
			layout: DEFAULT_DESKTOP_LAYOUT,
			pageMotionSlots: [slot],
			pageMotionSurface: {
				center: { x: 540, y: 1170 },
				size: { width: 1080, height: 2100 },
			},
		});

		expect(motionInternals(scene).appLaunchPageMotionSourceRect(sourceFor(notes))).toEqual(
			projectedQuadBounds(projectPlane(pose, slot.size, DEFAULT_DESKTOP_LAYOUT.camera)),
		);
	});

	it("resolves dedicated page and Dock capture layers from theme capabilities", () => {
		const scene = Object.create(LauncherScene.prototype) as LauncherScene;
		const backgroundRoot = {} as Container;
		const dockRoot = {} as Container;
		const pagesViewport = {} as Container;
		const sceneTexture = {} as Texture;
		const surfaceTexture = {} as Texture;
		const resolveOutput = vi.fn(() => surfaceTexture as Texture | undefined);
		Object.assign(captureInternals(scene), {
			appLaunchSourceRect: () => ({ x: 0, y: 0, width: 360, height: 420 }),
			backgroundRoot,
			dockRoot,
			modeAssets: { pageBricks: [{ kind: "texture" }] },
			pagesViewport,
			theme: { assets: { appLaunch: { side: { kind: "surface-edges" } } } },
			themeBackdropRenderer: {
				sceneTexture,
				resolveOutput,
			},
		});

		const dock = captureInternals(scene).appLaunchCaptureRequest({
			...sourceFor(notes),
			kind: "dock",
		});
		expect(dock.frontSources).toEqual([dockRoot]);
		expect(dock.side).toEqual({ kind: "screen-sampled", texture: surfaceTexture });
		expect(dock.shadowTexture).toBe(sceneTexture);

		const clearPage = captureInternals(scene).appLaunchCaptureRequest({
			...sourceFor(notes),
			kind: "page",
		});
		expect(clearPage.frontSources).toEqual([backgroundRoot, pagesViewport]);

		captureInternals(scene).modeAssets = {
			pageBricks: [{ kind: "backdrop-composite", coverage: "exact" }],
		};
		const compositePage = captureInternals(scene).appLaunchCaptureRequest({
			...sourceFor(notes),
			kind: "page",
		});
		expect(compositePage.frontSources).toEqual([pagesViewport]);

		resolveOutput.mockReturnValue(undefined);
		captureInternals(scene).modeAssets = { pageBricks: [{ kind: "texture" }] };
		captureInternals(scene).theme = {
			assets: { appLaunch: { side: { kind: "texture", texture: "flip-side.png" } } },
		};
		const textureFrom = vi.spyOn(Texture, "from").mockReturnValue(Texture.EMPTY);
		const page = captureInternals(scene).appLaunchCaptureRequest({
			...sourceFor(notes),
			kind: "page",
		});
		expect(page.frontSources).toEqual([pagesViewport]);
		expect(page.side).toEqual({ kind: "texture", texture: Texture.EMPTY });
		expect(textureFrom).toHaveBeenCalledWith("flip-side.png");
		textureFrom.mockRestore();
	});

	it("reuses one HTML slot across repeated transition reversals", () => {
		const harness = createHarness();
		expect(internals(harness.scene).requestAppOpen(sourceFor(notes), 0)).toBe(true);
		expect(harness.mount).toHaveBeenCalledOnce();
		expect(harness.animations.get("app-launch")?.(400)).toBe(true);
		expect(harness.controller.frame.progress).toBeCloseTo(0.4);

		expect(harness.scene.requestDesktop(400)).toBe(true);
		expect(internals(harness.scene).requestAppOpen(sourceFor(notes), 500)).toBe(true);
		expect(harness.createAppSurfaceSlot).toHaveBeenCalledOnce();
		expect(harness.mount).toHaveBeenCalledOnce();
		expect(harness.controller.frame.phase).toBe("opening");
	});

	it("opens and returns a folder child by direct surface hand-off", () => {
		const harness = createHarness();
		const source = sourceFor(notes, { content: true, brick: true }, "folder-child");

		expect(internals(harness.scene).requestAppOpen(source, 0)).toBe(true);
		expect(harness.controller.frame).toMatchObject({ phase: "app", progress: 1, settled: true });
		expect(harness.controller.activePresentationMode).toBe("direct");
		expect(harness.renderSession.begin).not.toHaveBeenCalled();
		expect(harness.animations.has("app-launch")).toBe(false);
		expect(source.view.container.visible).toBe(true);
		expect(source.view.brickContainer.visible).toBe(true);

		expect(harness.scene.requestDesktop(1)).toBe(true);
		expect(harness.controller.frame).toMatchObject({
			phase: "desktop",
			progress: 0,
			settled: true,
		});
		expect(harness.unmount).toHaveBeenCalledOnce();
		expect(harness.renderSession.clear).not.toHaveBeenCalled();
	});

	it("rejects a second app while the first one is opening", () => {
		const harness = createHarness();
		internals(harness.scene).requestAppOpen(sourceFor(notes), 0);

		expect(internals(harness.scene).requestAppOpen(sourceFor(weather), 100)).toBe(false);
		expect(harness.createAppSurfaceSlot).toHaveBeenCalledOnce();
		expect(harness.controller.activeAppId).toBe("notes");
	});

	it("forwards a changed full duration to the next launch run", () => {
		const harness = createHarness();
		expect(harness.scene.setAppLaunchDurationMs(2_000)).toBe(true);
		internals(harness.scene).requestAppOpen(sourceFor(notes), 0);
		harness.animations.get("app-launch")?.(400);
		expect(harness.controller.frame.progress).toBeCloseTo(0.2);
		expect(harness.renderFrames.at(-1)).toEqual(harness.controller.frame);
	});

	it("feeds the same lifecycle frame to WebGL and releases its capture after desktop", () => {
		const harness = createHarness();
		internals(harness.scene).requestAppOpen(sourceFor(notes), 0);
		expect(harness.renderSession.begin).toHaveBeenCalledWith(harness.captureRequest);

		harness.animations.get("app-launch")?.(400);
		expect(harness.renderFrames.at(-1)).toEqual(harness.controller.frame);

		harness.scene.requestDesktop(400);
		harness.animations.get("app-launch")?.(800);
		expect(harness.controller.frame.phase).toBe("desktop");
		expect(harness.renderFrames.at(-1)).toEqual(harness.controller.frame);
		expect(harness.renderSession.clear).toHaveBeenCalledOnce();
		expect(harness.unmount).toHaveBeenCalledOnce();
	});

	it("releases one presentation transaction and can open the same Cell again", () => {
		const harness = createHarness();
		const source = sourceFor(notes);
		internals(harness.scene).requestAppOpen(source, 0);
		expect(source.view.container.visible).toBe(false);
		expect(source.view.brickContainer.visible).toBe(false);

		harness.animations.get("app-launch")?.(1_000);
		harness.scene.requestDesktop(1_000);
		// The captured front face remains the only visual owner during closing.
		expect(source.view.container.visible).toBe(false);
		expect(source.view.brickContainer.visible).toBe(false);
		harness.animations.get("app-launch")?.(2_000);
		expect(harness.controller.frame.phase).toBe("desktop");
		expect(source.view.container.visible).toBe(true);
		expect(source.view.brickContainer.visible).toBe(true);

		expect(internals(harness.scene).requestAppOpen(source, 2_001)).toBe(true);
		expect(harness.renderSession.begin).toHaveBeenCalledTimes(2);
		expect(harness.createAppSurfaceSlot).toHaveBeenCalledTimes(2);
		expect(harness.mount).toHaveBeenCalledTimes(2);
		expect(harness.controller.frame.phase).toBe("opening");
		expect(source.view.container.visible).toBe(false);
		expect(source.view.brickContainer.visible).toBe(false);
	});

	it("restores the exact pre-launch visibility instead of forcing hidden layers on", () => {
		const harness = createHarness();
		const source = sourceFor(notes, { content: true, brick: false });
		internals(harness.scene).requestAppOpen(source, 0);
		harness.animations.get("app-launch")?.(1_000);
		harness.scene.requestDesktop(1_000);
		expect(source.view.container.visible).toBe(false);
		expect(source.view.brickContainer.visible).toBe(false);
		harness.animations.get("app-launch")?.(2_000);
		expect(source.view.container.visible).toBe(true);
		expect(source.view.brickContainer.visible).toBe(false);
	});

	it("keeps one source owner across repeated interruption", () => {
		const harness = createHarness();
		const source = sourceFor(notes);
		internals(harness.scene).requestAppOpen(source, 0);
		harness.animations.get("app-launch")?.(400);
		harness.scene.requestDesktop(400);
		expect(source.view.container.visible).toBe(false);
		internals(harness.scene).requestAppOpen(source, 500);
		expect(harness.renderSession.begin).toHaveBeenCalledOnce();
	});

	it("atomically replaces an app only after its close has started", () => {
		const harness = createHarness();
		const notesSource = sourceFor(notes);
		const weatherSource = sourceFor(weather);
		internals(harness.scene).requestAppOpen(notesSource, 0);
		harness.animations.get("app-launch")?.(1_000);
		harness.scene.requestDesktop(1_000);

		expect(internals(harness.scene).requestAppOpen(weatherSource, 1_100)).toBe(true);
		expect(harness.unmount).toHaveBeenCalledOnce();
		expect(harness.mount).toHaveBeenCalledTimes(2);
		expect(harness.renderSession.clear).toHaveBeenCalledOnce();
		expect(harness.renderSession.begin).toHaveBeenCalledTimes(2);
		expect(notesSource.view.container.visible).toBe(true);
		expect(weatherSource.view.container.visible).toBe(false);
		expect(harness.controller.activeAppId).toBe("weather");
	});
});
