import { describe, expect, it, vi } from "vitest";
import type { LauncherApp, LauncherFolder, LauncherItem } from "../domain/apps";
import { createFolderPagerForPages } from "../interaction/folderPager";
import { DEFAULT_DESKTOP_LAYOUT } from "../layout/design";
import type { LauncherSemanticProjection } from "../semantic/launcherDomLayout";
import { createLauncherActor } from "../state/pager";
import { LauncherScene } from "./LauncherScene";

const calculator: LauncherApp = {
	id: "calculator",
	name: "计算器",
	iconUrl: "calculator.png",
};
const weather: LauncherApp = { id: "weather", name: "天气", iconUrl: "weather.png" };
const notes: LauncherApp = { id: "notes", name: "便签", iconUrl: "notes.png" };
const tools: LauncherFolder = {
	kind: "folder",
	id: "tools",
	name: "工具",
	children: [weather, notes],
};

type AnimationCallback = (time: number) => boolean;

interface SceneTestInternals {
	animatePageDotsVisibility: ReturnType<typeof vi.fn>;
	animatePagePagingDepth: ReturnType<typeof vi.fn>;
	animatePagingDepth: ReturnType<typeof vi.fn>;
	configureCanvasAccessibility(): void;
	destroyed: boolean;
	folderPageSettleSource?: "pointer" | "semantic";
	folderPageSettleTarget?: number;
	folderSession?: {
		folder: LauncherFolder;
		phase: "opening" | "open" | "returning" | "closing";
		itemPages: readonly (readonly (LauncherApp | undefined)[])[];
		pager: ReturnType<typeof createFolderPagerForPages>;
	};
	markSemanticStructureChanged(): void;
	onSemanticProjection?: (projection: Readonly<LauncherSemanticProjection>) => void;
	openFolder: ReturnType<typeof vi.fn>;
	programmaticPageSource?: "drag" | "semantic";
	programmaticPageTarget?: number;
	pointerMode: "idle" | "candidate" | "paging" | "dragging";
	publishSemanticProjection(
		snapshot?: ReturnType<ReturnType<typeof createLauncherActor>["getSnapshot"]>,
	): void;
	resetPointer(): void;
	semanticStructureRevision: number;
	settlePageTimeline?: {
		fromOffset: number;
		toOffset: number;
		startedAt: number;
		durationMs: number;
	};
	startDesktopDotSlide: ReturnType<typeof vi.fn>;
	syncState: ReturnType<typeof vi.fn>;
}

function internals(scene: LauncherScene) {
	return scene as unknown as SceneTestInternals & Record<string, unknown>;
}

function fakeCanvas() {
	const attributes = new Map<string, string>();
	return {
		attributes,
		dataset: {} as Record<string, string>,
		getAttribute: (name: string) => attributes.get(name) ?? null,
		removeAttribute: (name: string) => attributes.delete(name),
		setAttribute: (name: string, value: string) => attributes.set(name, value),
	};
}

function createSceneHarness() {
	// Mounting a Pixi Application is intentionally outside this unit boundary. The
	// public dispatcher and its real Scene timelines run unchanged against the same
	// actor/model fields, while GPU resources are replaced by narrow recording ports.
	const scene = Object.create(LauncherScene.prototype) as LauncherScene;
	const actor = createLauncherActor(2, DEFAULT_DESKTOP_LAYOUT.viewport.width);
	actor.start();
	actor.send({ type: "INTRO_FINISHED" });
	const animations = new Map<string, AnimationCallback>();
	const canvas = fakeCanvas();
	const openFolder = vi.fn();
	const syncState = vi.fn();
	const animatePagingDepth = vi.fn();
	const animatePagePagingDepth = vi.fn();
	const animatePageDotsVisibility = vi.fn();
	const effectRunSample = vi.fn(() => ({ effectId: "gather-icon", pivotPage: 0 }) as const);
	const createEffectRun = vi.fn(() => ({ sample: effectRunSample }));
	const startDesktopDotSlide = vi.fn();

	Object.assign(internals(scene), {
		activePointerId: undefined,
		actor,
		animatePageDotsVisibility,
		animatePagePagingDepth,
		animatePagingDepth,
		app: { canvas },
		cellViews: [[{}], [{}]],
		destroyed: false,
		dockCellViews: [],
		dockItems: [],
		dragSession: undefined,
		draggedView: undefined,
		folderPageSettleSource: undefined,
		folderPageSettleTarget: undefined,
		folderSession: undefined,
		initialized: true,
		layout: DEFAULT_DESKTOP_LAYOUT,
		onSemanticProjection: undefined,
		openFolder,
		pageItems: [[tools, calculator], [notes]],
		pageMotionStrategy: { settleDurationMs: 300, createEffectRun },
		pointerCurrent: { x: -10_000, y: -10_000 },
		pointerMode: "idle",
		programmaticPageSource: undefined,
		programmaticPageTarget: undefined,
		scheduler: {
			start: (name: string, callback: AnimationCallback) => animations.set(name, callback),
			stop: (name: string) => animations.delete(name),
		},
		semanticStructureRevision: 0,
		showAppNames: true,
		startDesktopDotSlide,
		syncState,
		trashActive: false,
		viewportTransform: { scale: 1, x: 0, y: 0 },
	});

	return {
		actor,
		animations,
		canvas,
		scene,
		spies: {
			animatePageDotsVisibility,
			animatePagePagingDepth,
			animatePagingDepth,
			createEffectRun,
			effectRunSample,
			openFolder,
			startDesktopDotSlide,
			syncState,
		},
	};
}

describe("LauncherScene semantic bridge", () => {
	it("uses the real desktop page timeline and releases semantic ownership", () => {
		const harness = createSceneHarness();

		expect(
			harness.scene.dispatchSemanticCommand({
				type: "move-page",
				scope: "desktop",
				direction: 1,
				anchorItemId: "tools",
			}),
		).toBe(true);
		expect(internals(harness.scene).programmaticPageSource).toBe("semantic");
		expect(internals(harness.scene).programmaticPageTarget).toBe(1);
		expect(harness.spies.createEffectRun).toHaveBeenCalledOnce();
		expect(harness.spies.effectRunSample).toHaveBeenCalledOnce();
		expect(harness.spies.startDesktopDotSlide).toHaveBeenCalledOnce();

		const frame = harness.animations.get("programmatic-desktop-page");
		expect(frame).toBeDefined();
		expect(frame?.(Number.POSITIVE_INFINITY)).toBe(false);
		expect(harness.actor.getSnapshot().context.pageIndex).toBe(1);
		expect(internals(harness.scene).programmaticPageSource).toBeUndefined();
		expect(internals(harness.scene).programmaticPageTarget).toBeUndefined();
		expect(harness.spies.animatePagePagingDepth).toHaveBeenLastCalledWith(false);
		harness.actor.stop();
	});

	it("uses the real folder settle and clears its command lock", () => {
		const harness = createSceneHarness();
		const session = {
			folder: tools,
			phase: "open" as const,
			itemPages: [[weather], [notes]],
			pager: createFolderPagerForPages(2, DEFAULT_DESKTOP_LAYOUT.folder.pageStride),
		};
		internals(harness.scene).folderSession = session;

		expect(
			harness.scene.dispatchSemanticCommand({
				type: "move-page",
				scope: "folder",
				folderId: "tools",
				direction: 1,
				anchorItemId: "weather",
			}),
		).toBe(true);
		expect(internals(harness.scene).folderPageSettleSource).toBe("semantic");
		expect(internals(harness.scene).folderPageSettleTarget).toBe(1);

		const frame = harness.animations.get("folder-page-settle");
		expect(frame).toBeDefined();
		expect(frame?.(Number.POSITIVE_INFINITY)).toBe(false);
		expect(session.pager.pageIndex).toBe(1);
		expect(internals(harness.scene).folderPageSettleSource).toBeUndefined();
		expect(internals(harness.scene).folderPageSettleTarget).toBeUndefined();
		expect(harness.spies.animatePageDotsVisibility).toHaveBeenLastCalledWith("folder", "retiring");
		harness.actor.stop();
	});

	it("validates folder anchors and reports rejected commands without side effects", () => {
		const harness = createSceneHarness();

		expect(
			harness.scene.dispatchSemanticCommand({ type: "open-folder", folderId: "missing" }),
		).toBe(false);
		expect(harness.spies.openFolder).not.toHaveBeenCalled();
		expect(harness.scene.dispatchSemanticCommand({ type: "open-folder", folderId: "tools" })).toBe(
			true,
		);
		expect(harness.spies.openFolder).toHaveBeenCalledOnce();

		Object.assign(internals(harness.scene), { activePointerId: 7 });
		expect(harness.scene.dispatchSemanticCommand({ type: "open-folder", folderId: "tools" })).toBe(
			false,
		);
		expect(harness.spies.openFolder).toHaveBeenCalledOnce();
		harness.actor.stop();
	});

	it("locks semantic commands only while opening or showing an application", () => {
		const harness = createSceneHarness();
		const publish = vi.fn<(projection: Readonly<LauncherSemanticProjection>) => void>();
		Object.assign(internals(harness.scene), {
			appLaunchController: { frame: { phase: "opening" } },
			onSemanticProjection: publish,
		});
		internals(harness.scene).publishSemanticProjection();
		expect(publish.mock.lastCall?.[0].snapshot.applicationObscured).toBe(true);
		expect(harness.scene.dispatchSemanticCommand({ type: "open-folder", folderId: "tools" })).toBe(
			false,
		);

		Object.assign(internals(harness.scene), {
			appLaunchController: { frame: { phase: "closing" } },
		});
		expect(harness.scene.dispatchSemanticCommand({ type: "open-folder", folderId: "tools" })).toBe(
			true,
		);
		harness.actor.stop();
	});

	it("deduplicates stable projections and stops publishing after destruction", () => {
		const harness = createSceneHarness();
		const publish = vi.fn<(projection: Readonly<LauncherSemanticProjection>) => void>();
		internals(harness.scene).onSemanticProjection = publish;
		const snapshot = harness.actor.getSnapshot();

		internals(harness.scene).publishSemanticProjection(snapshot);
		internals(harness.scene).publishSemanticProjection(snapshot);
		expect(publish).toHaveBeenCalledTimes(1);

		Object.assign(internals(harness.scene), {
			pageItems: [[tools, calculator, weather], [notes]] satisfies readonly (readonly (
				| LauncherItem
				| undefined
			)[])[],
		});
		internals(harness.scene).markSemanticStructureChanged();
		internals(harness.scene).publishSemanticProjection(snapshot);
		expect(publish).toHaveBeenCalledTimes(2);
		expect(publish.mock.calls[1]?.[0].snapshot.pages[0]?.items).toHaveLength(3);

		internals(harness.scene).destroyed = true;
		internals(harness.scene).markSemanticStructureChanged();
		internals(harness.scene).publishSemanticProjection(snapshot);
		expect(publish).toHaveBeenCalledTimes(2);
		harness.actor.stop();
	});

	it("does not expose pointer candidates or zero-distance settles as paging", () => {
		const harness = createSceneHarness();
		const publish = vi.fn<(projection: Readonly<LauncherSemanticProjection>) => void>();
		internals(harness.scene).onSemanticProjection = publish;
		internals(harness.scene).pointerMode = "candidate";
		harness.actor.send({
			type: "POINTER_DOWN",
			x: 100,
			time: 0,
			currentOffset: 0,
		});

		internals(harness.scene).publishSemanticProjection(harness.actor.getSnapshot());
		expect(publish.mock.lastCall?.[0].snapshot.interaction.phase).toBe("idle");

		harness.actor.send({ type: "POINTER_UP", x: 100, time: 16, dragging: false });
		internals(harness.scene).settlePageTimeline = {
			fromOffset: 0,
			toOffset: 0,
			startedAt: 16,
			durationMs: 300,
		};
		internals(harness.scene).publishSemanticProjection(harness.actor.getSnapshot());
		expect(publish).toHaveBeenCalledTimes(1);
		expect(publish.mock.lastCall?.[0].snapshot.interaction.phase).toBe("idle");
		harness.actor.stop();
	});

	it("publishes only owned paging and keeps landing drags locked until release", () => {
		const harness = createSceneHarness();
		const publish = vi.fn<(projection: Readonly<LauncherSemanticProjection>) => void>();
		internals(harness.scene).onSemanticProjection = publish;

		internals(harness.scene).settlePageTimeline = {
			fromOffset: -180,
			toOffset: 0,
			startedAt: 0,
			durationMs: 300,
		};
		internals(harness.scene).publishSemanticProjection();
		expect(publish.mock.lastCall?.[0].snapshot.interaction.phase).toBe("paging");

		Object.assign(internals(harness.scene), {
			settlePageTimeline: undefined,
			pointerMode: "idle",
			draggedView: {},
		});
		internals(harness.scene).publishSemanticProjection();
		expect(publish.mock.lastCall?.[0].snapshot.interaction.phase).toBe("dragging");

		Object.assign(internals(harness.scene), {
			activePointerId: 7,
			draggedView: undefined,
			pointerMode: "dragging",
		});
		internals(harness.scene).publishSemanticProjection();
		internals(harness.scene).resetPointer();
		expect(publish.mock.lastCall?.[0].snapshot.interaction.phase).toBe("idle");
		expect(internals(harness.scene).pointerMode).toBe("idle");
		harness.actor.stop();
	});

	it("only hides the Canvas when a semantic projection consumer exists", () => {
		const withoutConsumer = createSceneHarness();
		internals(withoutConsumer.scene).configureCanvasAccessibility();
		expect(withoutConsumer.canvas.getAttribute("aria-hidden")).toBeNull();
		expect(withoutConsumer.canvas.getAttribute("aria-label")).toBe(
			"Smartisan Launcher WebGL scene",
		);

		const withConsumer = createSceneHarness();
		internals(withConsumer.scene).onSemanticProjection = () => undefined;
		internals(withConsumer.scene).configureCanvasAccessibility();
		expect(withConsumer.canvas.getAttribute("aria-hidden")).toBe("true");
		expect(withConsumer.canvas.getAttribute("aria-label")).toBeNull();
		withoutConsumer.actor.stop();
		withConsumer.actor.stop();
	});
});
