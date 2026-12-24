import {
	Application,
	Assets,
	Container,
	Graphics,
	Sprite,
	Text,
	Texture,
	type WebGLRenderer,
} from "pixi.js";
import type { AppLaunchSourceRect } from "../animation/appLaunchMotion";
import {
	ORIGINAL_INTERACTION,
	beginFolderTransition,
	folderChildDetailsAlpha,
	pagingDepthScales,
	pressedContentTintMultiplier,
	samplePageDotSlide,
	sampleFolderTransition,
	sampleFolderTransitionRun,
	type FolderTransitionDirection,
	type FolderTransitionSample,
	type PageDotSlideRun,
} from "../animation/interaction";
import {
	ORIGINAL_PAGE_DOTS_VISIBILITY,
	beginPageDotsVisibility,
	samplePageDotsVisibility,
	type PageDotsVisibilityPhase,
} from "../animation/pageDotsVisibility";
import type { PageEffectId } from "../animation/pageEffectCatalog";
import type {
	PageMotionEffectRun,
	PageMotionEffectState,
	PageMotionFrame,
	PageMotionStrategy,
	PageMotionTimeline,
} from "../animation/pageMotion";
import { pageMotionRegistry } from "../animation/pageMotionRegistry";
import {
	ORIGINAL_SENSED_ICON_SHADOW,
	clampSensedIconShadowLux,
	createDefaultSensedIconShadowSimulation,
	resolveSensedIconShadowFrame,
	sensedIconShadowLightEasing,
	type SensedIconShadowSimulation,
} from "../animation/sensedIconShadow";
import {
	applySlotMotionPlan,
	originalSlotMotionStrategy,
	type PlannedSlotMotion,
	type SlotMotionPlan,
	type SlotMotionRun,
	type SlotMotionPhase,
	type SlotMotionPath,
} from "../animation/slotMotion";
import {
	interpolateRgb,
	rgbTint,
	sampleUnlockFrame,
	unlockDurationMs,
	unlockModulationTint,
} from "../animation/unlock";
import {
	createLauncherPages,
	dockApps as initialDockApps,
	isLauncherFolder,
	launcherItems,
	type LauncherApp,
	type LauncherFolder,
	type LauncherItem,
} from "../domain/apps";
import { resolveLauncherIconSource } from "../domain/icons";
import {
	dockTargetCount,
	isPointInDockRegion,
	resolveDockDropIndex,
} from "../interaction/dockIntent";
import {
	pendingDockSwap,
	planDragTarget,
	prepareDragLanding,
	setDragSurface,
	startDragSession,
	updateDragLocation,
	type DragSession,
} from "../interaction/dragSession";
import {
	folderInputPolicy,
	folderPointerScope,
	isPointInClosingFolderSource,
	isPointInOpenFolderInput,
	type FolderPhase,
	type FolderPointerScope,
} from "../interaction/folderInput";
import {
	commitFolderLayout,
	ensureFolderTrailingPage,
	folderPageItems,
	readFolderLayout,
	trimFolderTrailingPages,
	type FolderLayouts,
} from "../interaction/folderLayout";
import {
	beginFolderPageDrag,
	createFolderPagerForPages,
	dragFolderPage,
	finishFolderPage,
	folderPageTarget,
	freezeFolderPageForTransition,
	sampleFolderPagePointer,
	type FolderPagerState,
} from "../interaction/folderPager";
import {
	DESKTOP_EDGE_PAGE_DELAY_MS,
	FOLDER_EDGE_PAGE_DELAY_MS,
	GESTURE_SLOP,
	LONG_PRESS_MS,
	applyDragGrabOffset,
	distanceBetween,
	dragGrabOffset,
	edgePageDirection,
	folderEdgePageDirection,
	isHorizontalGesture,
	pointToCellIndex,
	pointToDockIndex,
	pointToFolderCellIndex,
	trashPlacementForDockDrag,
	type Point,
} from "../interaction/grid";
import { removeSlot } from "../interaction/items";
import {
	startReorderSession,
	updateReorderLocation,
	type ReorderSession,
} from "../interaction/reorderSession";
import {
	createPageSlots,
	flattenPageSlots,
	movePageSlot,
	moveSlot,
	pageDropLocation,
	pageItemCount,
	sameSlot,
	type PageSlot,
	type PageLocation,
	type SlotLocation,
} from "../interaction/slots";
import { isPointInTrashReaction, trashVerticalTrack } from "../interaction/trashGeometry";
import {
	DEFAULT_LAUNCHER_DEVICE_PROFILE,
	DEFAULT_LAUNCHER_GRID_MODE,
	cellCenter,
	cellLiftShadowSize,
	createDesktopLayout,
	dockCellCenter,
	fitDesignViewport,
	folderCellCenter,
	folderOpenInputBounds,
	folderPreviewCenterOffsetY,
	folderPreviewIconCenter,
	folderPreviewSize,
	launcherTextureResolutionForDensityMode,
	pageCellCenterInViewport,
	trashCenterX,
	type DesktopLayout,
	type CellContentMetrics,
	type DockTrashPlacement,
	type LauncherDeviceProfile,
	type LauncherGridMode,
} from "../layout/design";
import {
	DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID,
	launcherDesignRasterScale,
	launcherRendererViewport,
	resolveLauncherRenderResolution,
	type LauncherRenderResolutionId,
	type LauncherRenderResolutionProfile,
} from "../layout/renderResolution";
import { AppLaunchController } from "../runtime/AppLaunchController";
import { EdgePageScheduler } from "../runtime/EdgePageScheduler";
import { FrameScheduler } from "../runtime/FrameScheduler";
import {
	createLauncherDomLayout,
	type LauncherDomLayout,
	type LauncherSemanticProjection,
} from "../semantic/launcherDomLayout";
import {
	createLauncherSemanticSnapshot,
	type LauncherSemanticCommand,
	type LauncherSemanticInteractionPhase,
	type LauncherSemanticSnapshot,
	type LauncherSemanticSnapshotInput,
} from "../semantic/launcherSemantic";
import { createLauncherActor } from "../state/pager";
import {
	defaultLauncherAppearance,
	effectivePageEffect,
	resolveLauncherAppearance,
	type LauncherAppearanceSelection,
} from "../theme/appearance";
import {
	launcherThemeAssetUrls,
	pageBrickBackdropCoverage,
	type LauncherTheme,
	type LauncherThemeModeAssets,
} from "../theme/contract";
import { AppLaunchRenderer, type AppLaunchCaptureRequest } from "./appLaunchRenderer";
import type { AppSurfaceBackend, AppSurfaceSlot } from "./appSurface";
import {
	beginCellBrickTextureTransition,
	attachSensedIconShadow,
	attachCellView,
	attachCellViewAt,
	cellScreenPosition,
	cellWorldPosition,
	commitCellPresentationOffset,
	createCellView,
	destroyCellView,
	detachSensedIconShadow,
	sampleCellBrickTextureTransition,
	setCellLiftProgress,
	setCellAppNameVisibility,
	setCellPosition,
	setCellRenderOrder,
	setCellScreenPosition,
	styleCellViewForLocation,
	styleFolderChildView,
	syncCellSpatial,
	type CellView,
} from "./cellView";
import {
	createFolderTransitionPreview,
	createOpenFolderView,
	folderChildClosedScale,
	setFolderItemsClip,
	updateFolderPreviewGraphic,
} from "./folderView";
import { desktopPageRenderQueue, RENDER_QUEUE, spatialOrder } from "./layers";
import { LiveDragBackdropController } from "./liveDragBackdropController";
import { LiveDragBackdropRenderer, centeredLiveBackdropFrame } from "./liveDragBackdropRenderer";
import { createPageDots, setPageDotsAlpha, syncPageDots, type PageDotsView } from "./pageDots";
import { PageMotionRenderer } from "./pageMotionRenderer";
import {
	createPageVacancyView,
	pageSurfaceOwner,
	populateBoundaryEmptyPage,
	resolveDetachedBrickVisibility,
	type PageVacancyView,
} from "./pageSurface";
import { ScreenUnlockShadowRenderer, screenUnlockShadowEdges } from "./screenUnlockShadow";
import { originalSearchMagnifierMaskUrl, SearchMagnifierRenderer } from "./searchMagnifier";
import { SENSED_ICON_SHADOW_FOLDER_MASK_URL, SensedIconShadowRenderer } from "./sensedIconShadow";
import {
	indexCellViews,
	projectCellViewDock,
	projectCellViewPages,
	projectCellViewTransitions,
} from "./slotViewProjection";
import {
	applyRelativeDepth,
	applySpatialNode,
	applyViewportPlaneDepth,
	depthForPerspectiveScale,
	projectPoint,
	projectPlane,
	projectPlaneRegion,
	projectedQuadBounds,
	unprojectPoint,
	type SpatialNode,
} from "./spatial";
import { createSystemBarsView, type SystemBarsView } from "./systemBars";
import { ThemeBackdropRenderer } from "./themeBackdropRenderer";
import { createWebGlThemeIconRenderer, type ThemeIconRenderer } from "./themeIconRenderer";
import { ThemeSurfaceRenderer, type ThemeSurfaceView } from "./themeSurface";
import { analyzeTransparentWallpaperTone } from "./wallpaperTone";

type PointerMode = "idle" | "candidate" | "paging" | "dragging";
type LauncherActorSnapshot = ReturnType<ReturnType<typeof createLauncherActor>["getSnapshot"]>;

interface PageHitTarget {
	kind: "page";
	pageIndex: number;
	slotIndex: number;
	view: CellView;
}

interface DockHitTarget {
	kind: "dock";
	slotIndex: number;
	view: CellView;
}

interface FolderChildHitTarget {
	kind: "folder-child";
	pageIndex: number;
	slotIndex: number;
	view: CellView;
}

type HitTarget = PageHitTarget | DockHitTarget | FolderChildHitTarget;
type FlipAppLaunchSource = PageHitTarget | DockHitTarget;

interface SlotMotion {
	run: SlotMotionRun;
	pageBatchDetached: boolean;
	onComplete?: () => void;
}

interface SlotMotionOptions {
	delayMs?: number;
	onComplete?: () => void;
	phase: SlotMotionPhase;
	path?: SlotMotionPath;
	startedAt?: number;
}

interface FolderSession {
	folder: LauncherFolder;
	itemPages: PageSlot<LauncherApp>[][];
	origin: SlotLocation;
	pager: FolderPagerState;
	phase: FolderPhase;
	sourceView: CellView;
	transitionPageIndex: number;
	visual: FolderTransitionSample;
}

const DRAG_PAGE_DURATION_MS = ORIGINAL_INTERACTION.edgePageTransitionDurationMs;
// Source: page Cell long-press `CellAnimation` and pointer-up `CellStatusForPage`
// coordinate their complete lift/fall transactions at 0.2s and 0.3s.
const CELL_LIFT_DURATION_MS = 200;
const CELL_FALL_DURATION_MS = 300;
const DRAG_BRICK_DURATION_MS = 100;

const SENSED_ICON_SHADOW_APPS = [
	...launcherItems.flatMap((item) => (isLauncherFolder(item) ? item.children : [item])),
	...initialDockApps,
] as const;

const SENSED_ICON_SHADOW_ASSET_URLS = [
	...new Set([
		...SENSED_ICON_SHADOW_APPS.map(({ iconUrl }) => iconUrl),
		SENSED_ICON_SHADOW_FOLDER_MASK_URL,
	]),
];

function yieldSensedIconShadowPreparation() {
	return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

export interface LauncherSceneOptions {
	appearance?: LauncherAppearanceSelection;
	pageEffect?: PageEffectId;
	renderResolution?: LauncherRenderResolutionId;
	gridMode?: LauncherGridMode;
	deviceProfile?: Readonly<LauncherDeviceProfile>;
	showAppNames?: boolean;
	sensedIconShadow?: SensedIconShadowSimulation;
	onSensedIconShadowError?: (error: unknown) => void;
	onSemanticProjection?: (projection: Readonly<LauncherSemanticProjection>) => void;
	appLaunch?: Readonly<LauncherSceneAppLaunchOptions>;
}

export interface LauncherSceneAppLaunchOptions {
	readonly backend: AppSurfaceBackend;
	readonly createSurfaceSlot: (app: Readonly<LauncherApp>) => AppSurfaceSlot;
	readonly durationMs: number;
}

interface AppLaunchPresentationSession {
	readonly surface: AppSurfaceSlot;
	readonly source: FlipAppLaunchSource;
	readonly sourceVisibility: {
		readonly content: boolean;
		readonly brick: boolean;
	};
}

function cubicOut(value: number) {
	return 1 - (1 - value) ** 3;
}

function cloneSensedIconShadowSimulation(
	simulation: Readonly<SensedIconShadowSimulation>,
): SensedIconShadowSimulation {
	return {
		...simulation,
		deviceRotation: { ...simulation.deviceRotation },
	};
}

export class LauncherScene {
	private readonly app = new Application<WebGLRenderer>();
	private readonly actor: ReturnType<typeof createLauncherActor>;
	private readonly designRoot = new Container({ isRenderGroup: true });
	private readonly baseSceneRoot = new Container({ isRenderGroup: true });
	private readonly backgroundRoot = new Container();
	private readonly background = new Sprite();
	private readonly pagesViewport = new Container();
	private readonly pagesRoot = new Container();
	private readonly pageAuxiliaryRoot = new Container();
	private readonly pageProjectiveRoot = new Container();
	private readonly pageSurfaceShadowRoot = new Container();
	private readonly dragRoot = new Container({ isRenderGroup: true });
	private readonly appLaunchRoot = new Container({ isRenderGroup: true });
	private readonly pageViews: Container[] = [];
	private readonly pageBoundaryBeforeView = new Container();
	private readonly pageBoundaryAfterView = new Container();
	private readonly pageAffineRoots: Container[] = [];
	private readonly pageBrickLayers: Container[] = [];
	private readonly pageContentLayers: Container[] = [];
	private pageUnlockDepthCompositionActive = true;
	private readonly pageSpatialNodes = new Map<Container, SpatialNode>();
	private readonly appearanceSelection: LauncherAppearanceSelection;
	private readonly onSensedIconShadowError: ((error: unknown) => void) | undefined;
	private readonly onSemanticProjection:
		| ((projection: Readonly<LauncherSemanticProjection>) => void)
		| undefined;
	private semanticSnapshot: Readonly<LauncherSemanticSnapshot> | undefined;
	private semanticStructureRevision = 0;
	private semanticInputKey: string | undefined;
	private semanticDomLayout: Readonly<LauncherDomLayout> | undefined;
	private semanticDomLayoutKey: string | undefined;
	private publishedSemanticSnapshot: Readonly<LauncherSemanticSnapshot> | undefined;
	private publishedSemanticDomLayout: Readonly<LauncherDomLayout> | undefined;
	private theme: LauncherTheme;
	private modeAssets: LauncherThemeModeAssets;
	private readonly layout: DesktopLayout;
	private readonly renderResolution: Readonly<LauncherRenderResolutionProfile>;
	private readonly pageMotionSurface: {
		center: { x: number; y: number };
		size: { width: number; height: number };
	};
	private readonly pageMotionSlots: Array<{
		slotIndex: number;
		row: number;
		column: number;
		center: { x: number; y: number };
		size: { width: number; height: number };
	}>;
	private readonly trashTrack: ReturnType<typeof trashVerticalTrack>;
	private pageMotionRenderer: PageMotionRenderer | undefined;
	private readonly overlaySpatialNodes = new Map<Container, SpatialNode>();
	private pageMotionStrategy: PageMotionStrategy;
	private currentPageMotionFrame: Readonly<PageMotionFrame> | undefined;
	private pageMotionEffectRun: PageMotionEffectRun | undefined;
	private pageMotionEffectState: Readonly<PageMotionEffectState> | undefined;
	private readonly pageVacancyViews: PageVacancyView[][] = [];
	private pageSinkDepthZ = 0;
	private pageItems: PageSlot<LauncherItem>[][];
	private cellViews: PageSlot<CellView>[][] = [];
	private readonly dockRoot = new Container({ isRenderGroup: true });
	private readonly dockReplacementRoot = new Container({ isRenderGroup: true });
	private dockBackground: Sprite | undefined;
	private dockSurface: ThemeSurfaceView | undefined;
	private themeBackdropRenderer: ThemeBackdropRenderer | undefined;
	private themeSurfaceRenderer: ThemeSurfaceRenderer | undefined;
	private themeIconRenderer: ThemeIconRenderer | undefined;
	private screenUnlockShadowRenderer: ScreenUnlockShadowRenderer | undefined;
	private sensedIconShadowRenderer: SensedIconShadowRenderer | undefined;
	private sensedIconShadowPreparation: Promise<void> | undefined;
	private sensedIconShadowSimulation: SensedIconShadowSimulation;
	private sensedIconShadowRenderedLux: number;
	private showAppNames: boolean;
	private viewportTransform: ReturnType<typeof fitDesignViewport> | undefined;
	private liveDragBackdropRenderer: LiveDragBackdropRenderer | undefined;
	private liveDragBackdropController: LiveDragBackdropController | undefined;
	private searchMagnifierRenderer: SearchMagnifierRenderer | undefined;
	private dockItems: LauncherItem[] = [...initialDockApps];
	private dockCellViews: CellView[] = [];
	private readonly slotMotionStrategy = originalSlotMotionStrategy;
	private readonly slotMotions = new Map<CellView, SlotMotion>();
	private readonly landingViews = new Set<CellView>();
	private readonly dockReplacementPresentation = new Map<CellView, "target" | "returning">();
	private readonly dotsRoot = new Container();
	private desktopDots: PageDotsView | undefined;
	private desktopDotsAlpha = 0;
	private desktopDotOffset = 0;
	private desktopDotSlideTimeline: { run: PageDotSlideRun; startedAt: number } | undefined;
	private dotDepthZ = 0;
	private systemBarsView: SystemBarsView | undefined;
	private readonly trashOverlayRoot = new Container();
	private readonly trashRoot = new Container();
	private readonly trashShadow = new Sprite();
	private readonly trashSprite = new Sprite();
	private scheduler: FrameScheduler | undefined;
	private readonly appLaunchController: AppLaunchController | undefined;
	private appLaunchRenderer: AppLaunchRenderer | undefined;
	private readonly createAppSurfaceSlot:
		| ((app: Readonly<LauncherApp>) => AppSurfaceSlot)
		| undefined;
	private appLaunchPresentation: AppLaunchPresentationSession | undefined;
	private resizeObserver: ResizeObserver | undefined;
	private activePointerId: number | undefined;
	private pointerMode: PointerMode = "idle";
	private pointerScope: FolderPointerScope = "desktop";
	private pointerStart: Point = { x: 0, y: 0 };
	private pointerCurrent: Point = { x: 0, y: 0 };
	private pressedTarget: HitTarget | undefined;
	private longPressTimer: ReturnType<typeof setTimeout> | undefined;
	private readonly edgePageScheduler = new EdgePageScheduler();
	private programmaticPageTarget: number | undefined;
	private programmaticPageSource: "drag" | "semantic" | undefined;
	private dragSession: DragSession | undefined;
	private folderDragSession: ReorderSession<PageLocation> | undefined;
	private folderDragPageTarget: number | undefined;
	private folderPageSettleTarget: number | undefined;
	private folderPageSettleSource: "pointer" | "semantic" | undefined;
	private draggedView: CellView | undefined;
	private currentDragGrabOffset: Point = { x: 0, y: 0 };
	private desktopDragActive = false;
	private trashActive = false;
	private trashPlacement: DockTrashPlacement = "left";
	private readonly folderRoot = new Container();
	private folderBackdrop: Sprite | undefined;
	private folderBookcase: Container | undefined;
	private folderBookcaseCover: Container | undefined;
	private folderItemsRoot: Container | undefined;
	private folderItemsMask: Graphics | undefined;
	private folderDots: PageDotsView | undefined;
	private folderDotsAlpha = 0;
	private folderPageViews: Container[] = [];
	private folderTransitionPreview: Container | undefined;
	private folderSession: FolderSession | undefined;
	private folderLayouts: FolderLayouts<LauncherApp> = new Map();
	private folderChildPages: PageSlot<CellView>[][] = [];
	private folderTitle: Text | undefined;
	private settlePageTimeline:
		| { fromOffset: number; toOffset: number; startedAt: number; durationMs: number }
		| undefined;
	private programmaticPageTimeline: PageMotionTimeline | undefined;
	private destroyed = false;
	private initialized = false;

	constructor({
		appearance = defaultLauncherAppearance(),
		pageEffect = "default",
		renderResolution = DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID,
		gridMode = DEFAULT_LAUNCHER_GRID_MODE,
		deviceProfile = DEFAULT_LAUNCHER_DEVICE_PROFILE,
		showAppNames = true,
		sensedIconShadow = createDefaultSensedIconShadowSimulation(),
		onSensedIconShadowError,
		onSemanticProjection,
		appLaunch,
	}: LauncherSceneOptions = {}) {
		this.appearanceSelection = appearance;
		this.onSensedIconShadowError = onSensedIconShadowError;
		this.onSemanticProjection = onSemanticProjection;
		this.createAppSurfaceSlot = appLaunch?.createSurfaceSlot;
		this.appLaunchController = appLaunch
			? new AppLaunchController({
					backend: appLaunch.backend,
					durationMs: appLaunch.durationMs,
				})
			: undefined;
		this.theme = resolveLauncherAppearance(appearance);
		this.modeAssets = this.theme.modes[gridMode];
		this.layout = createDesktopLayout(gridMode, deviceProfile);
		this.renderResolution = resolveLauncherRenderResolution(renderResolution);
		const initialPages = createLauncherPages(this.layout.mode.capacity);
		this.actor = createLauncherActor(initialPages.length, this.layout.viewport.width);
		this.showAppNames = showAppNames;
		this.sensedIconShadowSimulation = cloneSensedIconShadowSimulation(sensedIconShadow);
		this.sensedIconShadowRenderedLux = clampSensedIconShadowLux(sensedIconShadow.ambientLux);
		this.pageItems = initialPages.map((page) => createPageSlots(page, this.layout.mode.capacity));
		const bounds = this.layout.pageSurfaceBounds;
		this.pageMotionSurface = {
			center: { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 },
			size: { width: bounds.width, height: bounds.height },
		};
		this.pageMotionSlots = Array.from({ length: this.layout.mode.capacity }, (_, slotIndex) => ({
			slotIndex,
			row: Math.floor(slotIndex / this.layout.mode.columns),
			column: slotIndex % this.layout.mode.columns,
			center: cellCenter(this.layout, slotIndex),
			size: { width: this.layout.cellWidth, height: this.layout.cellHeight },
		}));
		this.trashTrack = trashVerticalTrack(this.layout.mode.trash, this.layout.viewport.height);
		this.pageMotionStrategy = pageMotionRegistry.resolve(
			effectivePageEffect(appearance, pageEffect),
		);
	}

	private get dragLocation() {
		return this.dragSession?.location;
	}

	private get folderPageCapacity() {
		return this.layout.folder.gridColumns * this.layout.folder.gridRows;
	}

	async mount(host: HTMLElement) {
		const initialViewport = launcherRendererViewport(
			host.clientWidth,
			host.clientHeight,
			this.layout.viewport,
			this.renderResolution,
		);
		this.viewportTransform = initialViewport.transform;
		await this.app.init({
			preference: ["webgl"],
			antialias: true,
			// Source: PageScrollAnimationRotateIcon and PageWithRenderTarget put
			// front/back Cell planes and four-side bodies in one depth-tested queue.
			// Pixi needs an explicit root depth attachment for the same comparison.
			depth: true,
			autoDensity: true,
			autoStart: false,
			backgroundAlpha: 1,
			backgroundColor: 0x17191b,
			// Web adapter: keep the recovered Android coordinates logical and
			// select only the fitted design rectangle's output sample density.
			resolution: initialViewport.rendererResolution,
			width: initialViewport.hostWidth,
			height: initialViewport.hostHeight,
		});
		this.initialized = true;

		if (this.destroyed) {
			this.app.destroy(true, true);
			this.initialized = false;
			return;
		}
		this.app.canvas.className = "launcher-canvas";
		this.configureCanvasAccessibility();
		this.app.canvas.dataset.appearanceMode = this.appearanceSelection.mode;
		this.app.canvas.dataset.deviceProfile = this.layout.deviceProfile.id;
		this.app.canvas.dataset.textureResolution = launcherTextureResolutionForDensityMode(
			this.layout.deviceProfile.densityMode,
		);
		this.app.canvas.dataset.renderResolution = this.renderResolution.id;
		this.app.canvas.dataset.renderRaster = `${initialViewport.outputRaster.width}x${initialViewport.outputRaster.height}`;
		this.app.canvas.dataset.showAppNames = String(this.showAppNames);
		if (this.appearanceSelection.mode === "transparent") {
			this.app.canvas.dataset.transparentPageBricks = this.appearanceSelection.pageBrickStyle;
			this.app.canvas.dataset.transparentWallpaperBlur = String(
				this.appearanceSelection.blurWallpaper,
			);
		}
		this.app.canvas.dataset.gridMode = String(this.layout.mode.id);
		this.app.canvas.dataset.sensedIconShadow = String(this.sensedIconShadowSimulation.enabled);
		this.syncResolvedThemeDataset();
		host.append(this.app.canvas);

		this.scheduler = new FrameScheduler(() => {
			this.liveDragBackdropController?.beginFrame();
			this.themeSurfaceRenderer?.sync();
			this.pageMotionRenderer?.prepare();
			this.searchMagnifierRenderer?.prepare(
				this.dragSession ? this.draggedView?.searchMagnifier : undefined,
			);
			this.liveDragBackdropController?.prepare();
			this.app.render();
		});
		const sceneBuilt = await this.buildScene();
		if (!sceneBuilt || this.destroyed) return;
		this.actor.start();
		this.actor.subscribe(() => this.syncState());
		this.bindInput();
		this.observeSize(host);
		this.startIntro();
		this.scheduler.invalidate();
	}

	private configureCanvasAccessibility() {
		if (this.onSemanticProjection) {
			this.app.canvas.setAttribute("aria-hidden", "true");
			this.app.canvas.removeAttribute("aria-label");
			return;
		}
		// Web accessibility fallback: embedders that do not mount the semantic
		// projection must still expose one named scene instead of hiding both views.
		this.app.canvas.removeAttribute("aria-hidden");
		this.app.canvas.setAttribute("aria-label", "Smartisan Launcher WebGL scene");
	}

	destroy() {
		this.destroyed = true;
		this.clearLongPress();
		this.cancelEdgePage();
		this.resizeObserver?.disconnect();
		this.actor.stop();
		this.appLaunchController?.destroy();
		if (this.appLaunchPresentation) this.releaseAppLaunchPresentation();
		this.appLaunchRenderer?.destroy();
		this.appLaunchRenderer = undefined;
		this.dockReplacementPresentation.clear();
		this.pageMotionRenderer?.destroy();
		this.pageMotionRenderer = undefined;
		this.liveDragBackdropController?.clear();
		this.liveDragBackdropController = undefined;
		this.scheduler?.destroy();
		this.liveDragBackdropRenderer?.destroy();
		this.liveDragBackdropRenderer = undefined;
		this.searchMagnifierRenderer?.destroy();
		this.searchMagnifierRenderer = undefined;
		this.releaseScreenUnlockShadows();
		this.sensedIconShadowRenderer?.destroy();
		this.sensedIconShadowRenderer = undefined;
		this.themeSurfaceRenderer?.destroy();
		this.themeBackdropRenderer?.destroy();
		this.themeIconRenderer?.destroy();
		this.themeIconRenderer = undefined;
		this.pageBoundaryBeforeView.destroy({ children: true });
		this.pageBoundaryAfterView.destroy({ children: true });
		if (!this.initialized) return;
		this.unbindInput();
		this.app.destroy(true, { children: true });
		this.initialized = false;
	}

	setPageEffect(effectId: PageEffectId) {
		const strategy = pageMotionRegistry.resolve(
			effectivePageEffect(this.appearanceSelection, effectId),
		);
		if (strategy === this.pageMotionStrategy) return;
		this.pageMotionStrategy = strategy;
		this.pageMotionEffectRun = undefined;
		this.pageMotionEffectState = undefined;
		if (strategy.depthFeedback === "none") this.clearPageSinkDepth();
		if (this.pageViews.length > 0) {
			this.syncPageMotion();
			this.prewarmPageMotion();
			this.scheduler?.invalidate();
		}
	}

	/**
	 * Mirrors the original `launcher_hide_lable` ContentObserver update without
	 * rebuilding pages. `ApplicationProxy.i.g()` visits desktop pages, the active
	 * FolderPageView and Dock; existing and subsequently created Cells therefore
	 * consume the same scene-owned value while the opened folder title remains
	 * outside this Cell traversal.
	 */
	setShowAppNames(showAppNames: boolean) {
		if (showAppNames === this.showAppNames) return;
		this.showAppNames = showAppNames;
		if (this.initialized) this.app.canvas.dataset.showAppNames = String(showAppNames);
		for (const view of this.cellPresentationViews()) {
			setCellAppNameVisibility(view, showAppNames);
		}
		this.publishSemanticProjection();
		this.scheduler?.invalidate();
	}

	requestDesktop(nowMs = performance.now()) {
		if (this.destroyed) return false;
		const controller = this.appLaunchController;
		if (controller?.activePresentationMode === "flip" && !this.appLaunchPresentation) {
			throw new Error("Application exit requires an active visual presentation");
		}
		const changed = controller?.requestDesktop(nowMs) ?? false;
		if (changed) {
			this.applyAppLaunchFrame();
			this.publishSemanticProjection();
			this.continueAppLaunchTransition();
		}
		return changed;
	}

	setAppLaunchDurationMs(durationMs: number) {
		if (this.destroyed) return false;
		const controller = this.appLaunchController;
		if (!controller) return false;
		return controller.setDurationMs(durationMs);
	}

	private requestAppOpen(source: HitTarget, nowMs: number) {
		const controller = this.appLaunchController;
		const createSurfaceSlot = this.createAppSurfaceSlot;
		if (!controller || !createSurfaceSlot || this.destroyed) return false;
		const app = source.view.item;
		if (isLauncherFolder(app)) return false;

		let presentation = this.appLaunchPresentation;
		if (presentation && presentation.source.view.item.id !== app.id) {
			// Original 3.7.5 locks all touch input until WindowManager completes.
			// The Web replica intentionally permits a different Cell to supersede an
			// in-flight close. Finish the old one-surface transaction first; never
			// mount two application surfaces or run two launch clocks concurrently.
			if (!this.finishClosingAppLaunchPresentation()) return false;
			presentation = undefined;
		}
		const surface = presentation?.surface ?? createSurfaceSlot(app);
		let startsRenderSession = false;
		if (presentation === undefined && source.kind !== "folder-child") {
			startsRenderSession = true;
			this.beginAppLaunchPresentation(source, surface);
		}
		let changed: boolean;
		try {
			// Source: 3.7.5 `IconCellShoter.verifyEnv()` rejects FolderPageView;
			// `MainView.showCellClickShadow()` launches an in-folder item directly.
			// Keep the shared HTML lifecycle, but do not hide/capture the source or
			// create an artificial 300ms clock for this original no-flip branch.
			changed =
				source.kind === "folder-child"
					? controller.requestOpenDirect(surface)
					: controller.requestOpen(surface, nowMs);
		} catch (error) {
			if (startsRenderSession) this.releaseAppLaunchPresentation();
			throw error;
		}
		if (changed) {
			this.applyAppLaunchFrame();
			this.publishSemanticProjection();
			this.continueAppLaunchTransition();
		}
		return changed;
	}

	private beginAppLaunchPresentation(source: FlipAppLaunchSource, surface: AppSurfaceSlot) {
		const renderer = this.appLaunchRenderer;
		if (!renderer) throw new Error("Application-launch renderer is not initialized");
		renderer.begin(this.appLaunchCaptureRequest(source));
		this.appLaunchPresentation = {
			surface,
			source,
			sourceVisibility: {
				content: source.view.container.visible,
				brick: source.view.brickContainer.visible,
			},
		};
		// The captured front face is the sole visual owner until progress reaches
		// the desktop endpoint. Reversals therefore never reveal a second Cell.
		source.view.container.visible = false;
		source.view.brickContainer.visible = false;
	}

	private appLaunchCaptureRequest(source: FlipAppLaunchSource): AppLaunchCaptureRequest {
		const backdrop = this.themeBackdropRenderer;
		if (!backdrop) throw new Error("Application-launch capture requires the theme backdrop");
		const surfaceTexture = backdrop.resolveOutput("surface");
		const pageNeedsSceneBase =
			surfaceTexture !== undefined &&
			pageBrickBackdropCoverage(this.modeAssets.pageBricks) === undefined;
		const sideSpec = this.theme.assets.appLaunch.side;
		let side: AppLaunchCaptureRequest["side"];
		if (sideSpec.kind === "texture") {
			side = { kind: "texture", texture: Texture.from(sideSpec.texture) };
		} else {
			if (!surfaceTexture) {
				throw new Error("Application-launch surface-edge capture requires a theme surface");
			}
			side = { kind: "screen-sampled", texture: surfaceTexture };
		}
		return {
			source: this.appLaunchSourceRect(source),
			frontSources:
				source.kind === "dock"
					? // Source: 3.7.5 `drawCellOnDock()` composes the Dock surface and
						// selected Cell only. Gaussian Dock surfaces already own their
						// screen-space backdrop; the separate shadowRect fills transparency.
						[this.dockRoot]
					: // `drawCellOnPage()` adds BG_IMAGE_NAME only for the transparent
						// Gaussian clear Cell. Composite surfaces already draw their own
						// backdrop; non-Gaussian transparent pixels reveal shadowRect.
						pageNeedsSceneBase
						? [this.backgroundRoot, this.pagesViewport]
						: [this.pagesViewport],
			// Source: `IconCellShoter.sideCount` selects one active-package texture
			// for non-Gaussian themes or four live samples for Gaussian themes. The
			// resolved theme contract carries that distinction without id checks.
			side,
			// Source: `drawShadowBackground()` samples BG_IMAGE_NAME for both
			// page and Dock shots through a white TextureModularColorMaterial;
			// it never inherits the Gaussian main-background pre-color mask.
			shadowTexture: backdrop.sceneTexture,
		};
	}

	private releaseAppLaunchPresentation() {
		const presentation = this.appLaunchPresentation;
		try {
			this.appLaunchRenderer?.clear();
		} finally {
			// GPU cleanup and logical ownership are one transaction, but a failed
			// adapter teardown must never leave the actual Cell hidden or keep a
			// stale source that blocks the next application launch.
			if (presentation) {
				presentation.source.view.container.visible = presentation.sourceVisibility.content;
				presentation.source.view.brickContainer.visible = presentation.sourceVisibility.brick;
			}
			this.appLaunchPresentation = undefined;
		}
	}

	private appLaunchSourceRect(source: FlipAppLaunchSource): AppLaunchSourceRect {
		if (source.kind === "page") {
			const motionRect = this.appLaunchPageMotionSourceRect(source);
			if (motionRect) return motionRect;
		}
		const transform = this.viewportTransform ?? { x: 0, y: 0, scale: 1 };
		const globalCenter = source.view.container.getGlobalPosition();
		const world = source.view.container.worldTransform;
		const localScaleX = Math.hypot(world.a, world.b) / transform.scale;
		const localScaleY = Math.hypot(world.c, world.d) / transform.scale;
		const baseSize =
			source.kind === "dock"
				? { width: this.layout.cellWidth, height: this.layout.dockHeight }
				: { width: this.layout.cellWidth, height: this.layout.cellHeight };
		const width = baseSize.width * localScaleX;
		const height = baseSize.height * localScaleY;
		const centerX = (globalCenter.x - transform.x) / transform.scale;
		const centerY = (globalCenter.y - transform.y) / transform.scale;
		return { x: centerX - width / 2, y: centerY - height / 2, width, height };
	}

	private appLaunchPageMotionSourceRect(source: PageHitTarget): AppLaunchSourceRect | undefined {
		const frame = this.currentPageMotionFrame;
		if (!frame) return undefined;
		const usesProjectiveSlots = frame.requirements.slotProjection === "projective";
		const usesProjectivePage = frame.requirements.pageProjection === "projective";
		if (!usesProjectiveSlots && !usesProjectivePage) return undefined;
		const slot = this.pageMotionSlots[source.slotIndex];
		if (!slot) return undefined;

		if (usesProjectiveSlots) {
			const slotFrame = frame.slots.find(
				(candidate) =>
					candidate.source === "desktop-page" &&
					candidate.pageIndex === source.pageIndex &&
					candidate.slotIndex === source.slotIndex,
			);
			if (slotFrame?.visible && slotFrame.alpha > 0) {
				return projectedQuadBounds(projectPlane(slotFrame.pose, slot.size, frame.camera));
			}
		} else {
			const pageFrame = frame.pages.find(
				(candidate) =>
					candidate.source === "desktop-page" && candidate.pageIndex === source.pageIndex,
			);
			if (pageFrame?.visible && pageFrame.alpha > 0) {
				return projectedQuadBounds(
					projectPlaneRegion(
						pageFrame.pose,
						{
							x: slot.center.x - this.pageMotionSurface.center.x,
							y: slot.center.y - this.pageMotionSurface.center.y,
						},
						slot.size,
						frame.camera,
					),
				);
			}
		}

		// Projective strategies render only their active pages/faces. Once the
		// launch source leaves that set there is no visible surface to follow, so
		// continue toward its logical off-screen slot instead of the hidden affine
		// tree left behind at the previous projective sample.
		const pageOffset = this.actor.getSnapshot().context.pageOffset;
		return {
			x:
				slot.center.x +
				source.pageIndex * this.layout.viewport.width +
				pageOffset -
				slot.size.width / 2,
			y: slot.center.y - slot.size.height / 2,
			width: slot.size.width,
			height: slot.size.height,
		};
	}

	private applyAppLaunchFrame() {
		const controller = this.appLaunchController;
		const renderer = this.appLaunchRenderer;
		const presentation = this.appLaunchPresentation;
		if (!controller || !renderer?.active || !presentation) return;
		// While closing, paging is an intentional Web extension. The resolver uses
		// the latest total page frame for projective effects and the live Cell for
		// affine/Dock sources; an off-screen destination remains valid while sliding.
		if (controller.frame.target === 0) {
			renderer.setSource(this.appLaunchSourceRect(presentation.source));
		}
		renderer.apply(controller.frame);
	}

	private finishClosingAppLaunchPresentation() {
		const controller = this.appLaunchController;
		if (!controller || !this.appLaunchPresentation) return false;
		if (controller.frame.phase !== "closing") return false;
		if (!controller.finishClosingImmediately()) return false;
		this.scheduler?.stop("app-launch");
		this.applyAppLaunchFrame();
		this.releaseSettledDesktopPresentation();
		this.scheduler?.invalidate();
		return true;
	}

	private releaseSettledDesktopPresentation() {
		if (this.appLaunchController?.activeAppId !== undefined) return;
		if (this.appLaunchPresentation) this.releaseAppLaunchPresentation();
	}

	private continueAppLaunchTransition() {
		const controller = this.appLaunchController;
		const scheduler = this.scheduler;
		if (!controller || !scheduler) return;
		scheduler.stop("app-launch");
		this.releaseSettledDesktopPresentation();
		if (!controller.frame.settled) {
			scheduler.start("app-launch", (time) => {
				const running = controller.advance(time);
				this.applyAppLaunchFrame();
				this.releaseSettledDesktopPresentation();
				scheduler.invalidate();
				return running;
			});
		}
		scheduler.invalidate();
	}

	/**
	 * Accepts keyboard/assistive input without making the HTML projection a
	 * second Launcher controller. Commands resolve their anchor from the current
	 * model, then enter the same app, folder or paging lifecycles used by Canvas input.
	 */
	dispatchSemanticCommand(command: Readonly<LauncherSemanticCommand>): boolean {
		if (
			this.destroyed ||
			!this.initialized ||
			this.applicationObscuresLauncherSemantics() ||
			this.activePointerId !== undefined ||
			this.pointerMode !== "idle" ||
			this.dragSession ||
			this.draggedView
		) {
			return false;
		}

		if (command.type === "close-folder") {
			const session = this.folderSession;
			if (!session || session.folder.id !== command.folderId) return false;
			const phase = session.phase;
			this.closeFolder();
			return this.folderSession !== session || session.phase !== phase;
		}

		const snapshot = this.actor.getSnapshot();
		if (command.type === "open-app") {
			if (
				this.programmaticPageTarget !== undefined ||
				!snapshot.matches({ intro: "complete" }) ||
				!snapshot.matches({ pager: "idle" })
			) {
				return false;
			}

			let source: HitTarget | undefined;
			if (command.scope === "folder") {
				const session = this.folderSession;
				if (
					!session ||
					session.folder.id !== command.folderId ||
					session.phase !== "open" ||
					this.folderPageSettleTarget !== undefined
				) {
					return false;
				}
				const pageIndex = session.pager.pageIndex;
				const slotIndex =
					session.itemPages[pageIndex]?.findIndex((item) => item?.id === command.appId) ?? -1;
				const item = slotIndex >= 0 ? session.itemPages[pageIndex]?.[slotIndex] : undefined;
				const view = slotIndex >= 0 ? this.folderChildPages[pageIndex]?.[slotIndex] : undefined;
				if (view && item && !isLauncherFolder(item)) {
					source = { kind: "folder-child", pageIndex, slotIndex, view };
				}
			} else if (!this.folderSession && command.scope === "desktop") {
				const pageIndex = snapshot.context.pageIndex;
				const slotIndex =
					this.pageItems[pageIndex]?.findIndex((item) => item?.id === command.appId) ?? -1;
				const item = slotIndex >= 0 ? this.pageItems[pageIndex]?.[slotIndex] : undefined;
				const view = slotIndex >= 0 ? this.cellViews[pageIndex]?.[slotIndex] : undefined;
				if (view && item && !isLauncherFolder(item)) {
					source = { kind: "page", pageIndex, slotIndex, view };
				}
			} else if (!this.folderSession) {
				const slotIndex = this.dockItems.findIndex((item) => item.id === command.appId);
				const item = slotIndex >= 0 ? this.dockItems[slotIndex] : undefined;
				const view = slotIndex >= 0 ? this.dockCellViews[slotIndex] : undefined;
				if (view && item && !isLauncherFolder(item)) {
					source = { kind: "dock", slotIndex, view };
				}
			}

			return source ? this.requestAppOpen(source, performance.now()) : false;
		}

		if (command.type === "move-page") {
			if (!snapshot.matches({ intro: "complete" })) return false;
			if (command.scope === "folder") {
				const session = this.folderSession;
				if (
					!session ||
					session.folder.id !== command.folderId ||
					session.phase !== "open" ||
					this.folderPageSettleTarget !== undefined
				) {
					return false;
				}
				const currentPage = session.itemPages[session.pager.pageIndex];
				if (!currentPage?.some((item) => item?.id === command.anchorItemId)) return false;
				const targetPage = session.pager.pageIndex + command.direction;
				if (targetPage < 0 || targetPage >= session.pager.pageCount) return false;
				this.startFolderPageSettle(targetPage, "semantic");
				return true;
			}

			if (
				this.folderSession ||
				this.programmaticPageTarget !== undefined ||
				!snapshot.matches({ pager: "idle" })
			) {
				return false;
			}
			const page = this.pageItems[snapshot.context.pageIndex];
			const anchorSlotIndex = page?.findIndex((item) => item?.id === command.anchorItemId) ?? -1;
			if (anchorSlotIndex < 0) return false;
			const targetPage = snapshot.context.pageIndex + command.direction;
			if (targetPage < 0 || targetPage >= snapshot.context.pageCount) return false;
			this.pointerStart = cellCenter(this.layout, anchorSlotIndex);
			this.startProgrammaticDesktopPage(targetPage, "semantic");
			return true;
		}

		if (
			this.folderSession ||
			this.programmaticPageTarget !== undefined ||
			!snapshot.matches({ intro: "complete" }) ||
			!snapshot.matches({ pager: "idle" })
		) {
			return false;
		}

		const pageIndex = snapshot.context.pageIndex;
		const page = this.pageItems[pageIndex];
		const pageSlotIndex = page?.findIndex((item) => item?.id === command.folderId) ?? -1;
		const pageItem = pageSlotIndex >= 0 ? page?.[pageSlotIndex] : undefined;
		const pageView = pageSlotIndex >= 0 ? this.cellViews[pageIndex]?.[pageSlotIndex] : undefined;
		if (pageView && pageItem && isLauncherFolder(pageItem)) {
			this.openFolder(pageItem, {
				kind: "page",
				pageIndex,
				slotIndex: pageSlotIndex,
				view: pageView,
			});
			return true;
		}

		const dockSlotIndex = this.dockItems.findIndex((item) => item.id === command.folderId);
		const dockItem = dockSlotIndex >= 0 ? this.dockItems[dockSlotIndex] : undefined;
		const dockView = dockSlotIndex >= 0 ? this.dockCellViews[dockSlotIndex] : undefined;
		if (!dockView || !dockItem || !isLauncherFolder(dockItem)) return false;
		this.openFolder(dockItem, { kind: "dock", slotIndex: dockSlotIndex, view: dockView });
		return true;
	}

	setSensedIconShadow(simulation: Readonly<SensedIconShadowSimulation>) {
		const next = cloneSensedIconShadowSimulation(simulation);
		const wasEnabled = this.sensedIconShadowSimulation.enabled;
		this.sensedIconShadowSimulation = next;
		if (this.initialized) {
			this.app.canvas.dataset.sensedIconShadow = String(next.enabled);
		}
		this.scheduler?.stop("sensed-icon-shadow-light");
		const targetLux = clampSensedIconShadowLux(next.ambientLux);
		const renderer = this.sensedIconShadowRenderer;
		if (!renderer) {
			this.sensedIconShadowRenderedLux = targetLux;
			if (next.enabled && !this.sensedIconShadowPreparation) {
				void this.prepareSensedIconShadowRenderer(true);
			}
			return;
		}

		if (!next.enabled || !wasEnabled) {
			this.sensedIconShadowRenderedLux = targetLux;
			renderer.apply(resolveSensedIconShadowFrame(next, targetLux));
			this.scheduler?.invalidate();
			return;
		}

		const fromLux = this.sensedIconShadowRenderedLux;
		renderer.apply(resolveSensedIconShadowFrame(next, fromLux));
		if (
			Math.abs(targetLux - fromLux) <= ORIGINAL_SENSED_ICON_SHADOW.minimumLuxDelta ||
			!this.scheduler
		) {
			this.scheduler?.invalidate();
			return;
		}

		const startedAt = performance.now();
		this.scheduler.start("sensed-icon-shadow-light", (time) => {
			const progress = Math.min(
				1,
				Math.max(0, (time - startedAt) / ORIGINAL_SENSED_ICON_SHADOW.lightTransitionDurationMs),
			);
			const eased = sensedIconShadowLightEasing(progress);
			this.sensedIconShadowRenderedLux = fromLux + (targetLux - fromLux) * eased;
			renderer.apply(
				resolveSensedIconShadowFrame(
					this.sensedIconShadowSimulation,
					this.sensedIconShadowRenderedLux,
				),
			);
			if (progress >= 1) this.sensedIconShadowRenderedLux = targetLux;
			return progress < 1;
		});
	}

	private cellPresentationViews() {
		const views = new Set<CellView>();
		for (const page of this.cellViews) {
			for (const view of page) {
				if (view) views.add(view);
			}
		}
		for (const view of this.dockCellViews) views.add(view);
		for (const page of this.folderChildPages) {
			for (const view of page) {
				if (view) views.add(view);
			}
		}
		if (this.draggedView) views.add(this.draggedView);
		for (const view of this.landingViews) views.add(view);
		for (const view of this.slotMotions.keys()) views.add(view);
		return views;
	}

	private prepareSensedIconShadowRenderer(loadAssets: boolean): Promise<void> {
		if (this.sensedIconShadowRenderer || this.destroyed) return Promise.resolve();
		if (this.sensedIconShadowPreparation) return this.sensedIconShadowPreparation;

		const preparation = this.createSensedIconShadowRenderer(loadAssets);
		this.sensedIconShadowPreparation = preparation;
		const clearPreparation = () => {
			if (this.sensedIconShadowPreparation === preparation) {
				this.sensedIconShadowPreparation = undefined;
			}
		};
		void preparation.then(clearPreparation, (error: unknown) => {
			clearPreparation();
			if (this.destroyed) return;

			// The optional pipeline failed before it became usable. Keep Scene state,
			// the Canvas diagnostic attribute and the external control adapter on the
			// same disabled value; otherwise subsequent slider changes would keep
			// retrying a feature that still appears enabled.
			this.sensedIconShadowSimulation = {
				...this.sensedIconShadowSimulation,
				enabled: false,
			};
			if (this.initialized) this.app.canvas.dataset.sensedIconShadow = "false";
			if (this.onSensedIconShadowError) {
				try {
					this.onSensedIconShadowError(error);
				} catch (reportError) {
					console.error("Failed to report sensed icon-shadow preparation error", reportError);
				}
				return;
			}
			console.error("Failed to prepare sensed icon shadows", error);
		});
		return preparation;
	}

	private async createSensedIconShadowRenderer(loadAssets: boolean) {
		if (loadAssets) await Assets.load(SENSED_ICON_SHADOW_ASSET_URLS);
		if (this.destroyed) return;

		const currentFrame = resolveSensedIconShadowFrame(
			this.sensedIconShadowSimulation,
			this.sensedIconShadowRenderedLux,
		);
		const renderer = new SensedIconShadowRenderer(
			{ ...currentFrame, enabled: false },
			undefined,
			this.layout.viewport,
		);
		const attachedViews: CellView[] = [];
		try {
			for (let index = 0; index < SENSED_ICON_SHADOW_ASSET_URLS.length; index++) {
				const url = SENSED_ICON_SHADOW_ASSET_URLS[index]!;
				renderer.prepare({ key: url, texture: Texture.from(url) });
				if (index < SENSED_ICON_SHADOW_ASSET_URLS.length - 1) {
					await yieldSensedIconShadowPreparation();
					if (this.destroyed) {
						renderer.destroy();
						return;
					}
				}
			}

			for (const view of this.cellPresentationViews()) {
				if (view.sensedIconShadow) continue;
				attachSensedIconShadow(view, renderer);
				attachedViews.push(view);
			}
			if (this.viewportTransform) renderer.setViewportTransform(this.viewportTransform);
			renderer.apply(
				resolveSensedIconShadowFrame(
					this.sensedIconShadowSimulation,
					this.sensedIconShadowRenderedLux,
				),
			);
		} catch (error) {
			for (const view of attachedViews) detachSensedIconShadow(view);
			renderer.destroy();
			throw error;
		}

		this.sensedIconShadowRenderer = renderer;
		this.scheduler?.invalidate();
	}

	private syncResolvedThemeDataset() {
		this.app.canvas.dataset.theme = this.theme.id;
		this.app.canvas.dataset.modeAssetSource = String(this.modeAssets.sourceMode);
		this.app.canvas.dataset.folderAssetSource = String(this.modeAssets.folderSourceMode);
	}

	private async buildScene(): Promise<boolean> {
		if (this.appearanceSelection.mode === "transparent") {
			// Tone may select a different complete theme contract. Load only the
			// wallpaper input first, resolve that contract, then enumerate its assets.
			await Assets.load(this.appearanceSelection.wallpaper);
			if (this.destroyed) return false;
			const toneProfile = analyzeTransparentWallpaperTone(
				Texture.from(this.appearanceSelection.wallpaper),
			);
			this.theme = resolveLauncherAppearance(this.appearanceSelection, toneProfile.content);
			this.modeAssets = this.theme.modes[this.layout.mode.id];
			this.app.canvas.dataset.wallpaperContentTone = toneProfile.content;
			this.app.canvas.dataset.wallpaperStatusTone = toneProfile.status;
			this.app.canvas.dataset.wallpaperNavigationTone = toneProfile.navigation;
		}
		this.syncResolvedThemeDataset();
		const iconPresentation = this.theme.tokens.icon;
		const contentApps = SENSED_ICON_SHADOW_APPS;
		const resolvedIconSources = contentApps.map((app) =>
			resolveLauncherIconSource(app, iconPresentation.family, iconPresentation.familyFallback),
		);
		const resolvedIconFamilies = new Set(
			resolvedIconSources.map(({ resolvedFamily }) => resolvedFamily),
		);
		this.app.canvas.dataset.iconFamilyRequested = iconPresentation.family;
		this.app.canvas.dataset.iconFamilyResolved =
			resolvedIconFamilies.size === 1 ? [...resolvedIconFamilies][0]! : "mixed";
		this.app.canvas.dataset.iconFamilyFallback = String(
			resolvedIconSources.some(({ resolvedFamily }) => resolvedFamily === "archive-default"),
		);
		const magnifierMaskUrl = originalSearchMagnifierMaskUrl(this.layout.mode.id);
		const contentAssetUrls = [
			...new Set([
				...resolvedIconSources.map(({ url }) => url),
				...(magnifierMaskUrl ? [magnifierMaskUrl] : []),
				// The optional sensed-shadow cache uses original 192px Alpha rather
				// than themed family textures. Its extra sources remain absent from
				// the default-off scene and are loaded by the one-time preparation.
				...(this.sensedIconShadowSimulation.enabled ? SENSED_ICON_SHADOW_ASSET_URLS : []),
			]),
		];
		await Assets.load([
			...launcherThemeAssetUrls(this.theme, this.modeAssets),
			...contentAssetUrls,
		]);
		if (this.destroyed) return false;
		this.themeIconRenderer = createWebGlThemeIconRenderer(
			this.app.renderer,
			this.theme.tokens.icon,
		);
		if (this.sensedIconShadowSimulation.enabled) {
			await this.prepareSensedIconShadowRenderer(false);
			if (this.destroyed) return false;
		}
		this.themeBackdropRenderer = new ThemeBackdropRenderer(
			this.theme.assets.background,
			this.app.renderer,
			this.layout.viewport,
		);
		this.themeSurfaceRenderer = new ThemeSurfaceRenderer(
			this.themeBackdropRenderer,
			this.layout.viewport,
		);
		this.themeSurfaceRenderer.connectDesignRoot(this.designRoot);
		this.searchMagnifierRenderer = new SearchMagnifierRenderer({
			renderer: this.app.renderer,
			baseSceneRoot: this.baseSceneRoot,
			trashOverlayRoot: this.trashOverlayRoot,
			designRoot: this.designRoot,
			layout: this.layout,
			setDesignSpaceCapture: (active) => {
				this.themeSurfaceRenderer?.setDesignSpaceCapture(active);
				this.sensedIconShadowRenderer?.setDesignSpaceCapture(active);
			},
		});
		this.screenUnlockShadowRenderer =
			this.theme.tokens.unlock.cellShadow === "inner-shadow"
				? new ScreenUnlockShadowRenderer()
				: undefined;
		this.pageMotionRenderer = new PageMotionRenderer({
			viewport: this.layout.viewport,
			designRasterScale: launcherDesignRasterScale(this.layout.viewport, this.renderResolution),
			pages: this.pageViews,
			boundaryEmptyPages: {
				before: this.pageBoundaryBeforeView,
				after: this.pageBoundaryAfterView,
			},
			affinePages: this.pageAffineRoots,
			projectiveLayer: this.pageProjectiveRoot,
			surfaceShadowLayer: this.pageSurfaceShadowRoot,
			resolvePageFoldShadowTexture: () => Texture.from(this.theme.assets.pageMotion.foldShadow),
			resolvePageLouverShadowTexture: () =>
				Texture.from(this.theme.assets.pageMotion.louverVerticalShadow),
			resolvePageRotateIconShadowTexture: () =>
				Texture.from(this.theme.assets.pageMotion.rotateIconShadow),
			resolvePageCellOuterShadow: () => {
				const shadow = this.modeAssets.cellLift?.shadow;
				if (!shadow) return undefined;
				return {
					texture: Texture.from(shadow.texture),
					size: cellLiftShadowSize(this.layout, shadow.geometry),
				};
			},
			rotateIconBodySource: this.pageBoundaryBeforeView,
			resolveProjectiveBackdropTexture: () => this.themeBackdropRenderer?.resolveOutput("surface"),
			projectiveBackdropCoverage: pageBrickBackdropCoverage(this.modeAssets.pageBricks),
			setProjectiveCapture: (active) => {
				this.themeSurfaceRenderer?.setProjectiveCapture(active);
				this.sensedIconShadowRenderer?.setProjectiveCapture(active, this.layout.pageSurfaceBounds);
			},
			auxiliaryBackgroundLayer: this.pageAuxiliaryRoot,
			background: this.background,
			resolveBackgroundBaseTint: () => this.themeBackdropRenderer?.backgroundBaseTint ?? 0xffffff,
			auxiliaryTextureUrls: {
				topEdge: this.theme.assets.pageMotion.topEdgeShadow,
				bottomEdge: this.theme.assets.pageMotion.bottomEdgeShadow,
			},
			surface: this.layout.pageSurfaceBounds,
			slots: this.pageMotionSlots,
			spatialNodes: this.pageSpatialNodes,
		});
		this.pageMotionRenderer.connect(this.app.renderer);
		if (this.theme.interaction.dragBackdrop === "live-local-gaussian") {
			this.liveDragBackdropRenderer = new LiveDragBackdropRenderer({
				renderer: this.app.renderer,
				baseSceneRoot: this.baseSceneRoot,
				layout: this.layout,
				setDesignSpaceCapture: (active) => {
					this.themeSurfaceRenderer?.setDesignSpaceCapture(active);
					this.sensedIconShadowRenderer?.setDesignSpaceCapture(active);
				},
			});
			if (!this.scheduler) throw new Error("Live drag backdrop requires the scene scheduler");
			this.liveDragBackdropController = new LiveDragBackdropController({
				capture: this.liveDragBackdropRenderer,
				scheduler: this.scheduler,
				surfaces: this.themeSurfaceRenderer,
			});
		}
		for (const boundary of [this.pageBoundaryBeforeView, this.pageBoundaryAfterView]) {
			populateBoundaryEmptyPage(
				boundary,
				this.layout,
				this.modeAssets.pageBricks,
				this.themeSurfaceRenderer,
			);
		}

		this.background.texture = this.themeBackdropRenderer.sceneTexture;
		this.background.tint = this.themeBackdropRenderer.backgroundBaseTint;
		this.background.width = this.layout.viewport.width;
		this.background.height = this.layout.viewport.height;
		this.backgroundRoot.addChild(this.background);
		this.baseSceneRoot.zIndex = RENDER_QUEUE.baseScene;
		this.baseSceneRoot.sortableChildren = true;
		this.backgroundRoot.zIndex = RENDER_QUEUE.background;
		this.pageSurfaceShadowRoot.zIndex = RENDER_QUEUE.pageSurfaceShadows;
		this.pagesViewport.zIndex = desktopPageRenderQueue(true);
		this.dockRoot.zIndex = RENDER_QUEUE.dock;
		this.dotsRoot.zIndex = RENDER_QUEUE.dots;
		this.systemBarsView = createSystemBarsView(
			this.theme.assets.systemBars,
			this.layout,
			this.themeSurfaceRenderer,
		);
		this.systemBarsView.root.zIndex = RENDER_QUEUE.systemBars;
		this.dockReplacementRoot.zIndex = RENDER_QUEUE.dockReplacement;
		this.dragRoot.zIndex = RENDER_QUEUE.drag;
		this.trashOverlayRoot.zIndex = RENDER_QUEUE.trashOverlay;
		this.folderRoot.zIndex = RENDER_QUEUE.folder;
		this.appLaunchRoot.zIndex = RENDER_QUEUE.appLaunch;
		this.designRoot.sortableChildren = true;
		this.pagesRoot.sortableChildren = true;
		this.pageAuxiliaryRoot.sortableChildren = true;
		this.pageAuxiliaryRoot.visible = false;
		this.pageProjectiveRoot.sortableChildren = true;
		this.pageProjectiveRoot.visible = false;
		this.pageSurfaceShadowRoot.sortableChildren = true;
		this.dockReplacementRoot.sortableChildren = true;
		this.dragRoot.sortableChildren = true;
		this.appLaunchRoot.sortableChildren = true;
		const pageSurfaceShadowMask = new Graphics()
			.rect(0, 0, this.layout.viewport.width, this.layout.viewport.height)
			.fill(0xffffff);
		this.pageSurfaceShadowRoot.addChild(pageSurfaceShadowMask);
		this.pageSurfaceShadowRoot.mask = pageSurfaceShadowMask;
		const pageMask = new Graphics()
			.rect(0, 0, this.layout.viewport.width, this.layout.viewport.height)
			.fill(0xffffff);
		this.pageAuxiliaryRoot.zIndex = -1;
		this.pagesRoot.addChild(this.pageAuxiliaryRoot, this.pageProjectiveRoot);
		this.pagesViewport.addChild(this.pagesRoot, pageMask);
		this.pagesViewport.mask = pageMask;
		this.baseSceneRoot.addChild(
			this.backgroundRoot,
			this.pageSurfaceShadowRoot,
			this.pagesViewport,
			this.dockRoot,
			this.dotsRoot,
			this.systemBarsView.root,
			this.dockReplacementRoot,
		);
		const basePresentation = [this.baseSceneRoot];
		if (this.liveDragBackdropRenderer) {
			this.liveDragBackdropRenderer.snapshot.zIndex = RENDER_QUEUE.baseScene;
			basePresentation.push(this.liveDragBackdropRenderer.snapshot);
		}
		this.designRoot.addChild(
			...basePresentation,
			this.dragRoot,
			this.trashOverlayRoot,
			this.folderRoot,
			this.appLaunchRoot,
		);
		this.app.stage.addChild(this.designRoot);
		if (this.appLaunchController) {
			this.appLaunchRenderer = new AppLaunchRenderer({
				renderer: this.app.renderer,
				layer: this.appLaunchRoot,
				viewport: this.layout.viewport,
				designRasterScale: launcherDesignRasterScale(this.layout.viewport, this.renderResolution),
				setDesignSpaceCapture: (active, origin) => {
					this.themeSurfaceRenderer?.setDesignSpaceCapture(active, origin);
					this.sensedIconShadowRenderer?.setDesignSpaceCapture(active, origin);
				},
			});
		}

		this.pageItems.forEach((apps, pageIndex) => this.createPage(apps, pageIndex));
		this.prewarmPageMotion();
		this.createDock();
		this.createDots();
		this.createEditOverlay();
		this.folderRoot.visible = false;
		return true;
	}

	private createEditOverlay() {
		this.trashRoot.position.set(
			trashCenterX(this.dockItems.length, this.trashPlacement, this.layout.viewport.width),
			this.trashTrack.displayY,
		);
		this.trashShadow.texture = Texture.from(this.theme.assets.trash.shadow);
		this.trashShadow.anchor.set(0.5);
		this.trashShadow.width = this.layout.mode.trash.width;
		this.trashShadow.height = this.layout.mode.trash.height;
		this.trashSprite.texture = Texture.from(this.theme.assets.trash.body);
		this.trashSprite.anchor.set(0.5);
		this.trashSprite.width = this.layout.mode.trash.width;
		this.trashSprite.height = this.layout.mode.trash.height;
		this.trashRoot.addChild(this.trashShadow, this.trashSprite);

		this.trashOverlayRoot.addChild(this.trashRoot);
		this.trashOverlayRoot.visible = false;
		this.drawTrashTarget(false);
	}

	private drawTrashTarget(active: boolean) {
		this.trashShadow.alpha = active ? 0.95 : 0.58;
		this.animateTrashTo(
			active ? this.trashTrack.floatY : this.trashTrack.displayY,
			active ? 100 : 200,
		);
	}

	private animateTrashTo(targetY: number, durationMs: number, onComplete?: () => void) {
		const startY = this.trashRoot.y;
		const startedAt = performance.now();
		this.scheduler?.start("trash-position", (time) => {
			const progress = Math.min(1, (time - startedAt) / durationMs);
			this.trashRoot.y = startY + (targetY - startY) * cubicOut(progress);
			if (progress >= 1) onComplete?.();
			return progress < 1;
		});
	}

	private setDesktopDragActive(active: boolean) {
		if (active === this.desktopDragActive) return;
		this.desktopDragActive = active;
		if (active) this.ensureDesktopDragTrailingPage();
		else {
			this.trimTrailingEmptyPages();
			// A drag can turn its temporary tail page into a real desktop page.
			// Refresh stable effect resources only after that transaction ends, not
			// while long-press is synchronously creating the temporary page.
			this.prewarmPageMotion();
		}
		const positions = this.captureDesignPositions();
		if (active) {
			this.trashOverlayRoot.visible = true;
			this.trashRoot.y = this.trashTrack.hiddenY;
			this.animateTrashTo(this.trashTrack.displayY, 200);
		} else {
			this.trashActive = false;
			this.trashShadow.alpha = 0.58;
			this.animateTrashTo(this.trashTrack.hiddenY, 300, () => {
				if (!this.desktopDragActive) this.trashOverlayRoot.visible = false;
			});
		}
		const dockMotionPhase: SlotMotionPhase = active ? "dock-avoid-enter" : "dock-avoid-exit";
		this.layoutSlots(positions, {
			motions: new Map<CellView, PlannedSlotMotion>(
				this.dockCellViews.map((view) => [view, { path: "direct", phase: dockMotionPhase }]),
			),
		});
		this.syncLiveDragBackdrop();
		this.syncState();
	}

	private syncLiveDragBackdrop() {
		const controller = this.liveDragBackdropController;
		if (!controller) return;
		const view = this.draggedView;
		const surface = view?.brickSurface;
		const shouldUseLiveBackdrop =
			this.desktopDragActive &&
			this.dragSession &&
			view?.brickRoot.visible &&
			surface?.kind === "backdrop-composite";
		controller.setTarget(
			shouldUseLiveBackdrop && view && surface?.kind === "backdrop-composite"
				? {
						identity: view,
						surface,
						frame: () => {
							const center = cellScreenPosition(view);
							const size = {
								width:
									view.layout.cellWidth * Math.abs(view.container.scale.x * view.brickRoot.scale.x),
								height:
									view.layout.cellHeight *
									Math.abs(view.container.scale.y * view.brickRoot.scale.y),
							};
							return centeredLiveBackdropFrame(center, size);
						},
					}
				: undefined,
		);
	}

	private pageCellViews() {
		return this.cellViews.flat().filter((view): view is CellView => view !== undefined);
	}

	private folderCells() {
		return flattenPageSlots(this.folderChildPages);
	}

	private folderCellEntries() {
		return this.folderChildPages.flatMap((page, pageIndex) =>
			page.flatMap((view, slotIndex) => (view ? [{ view, pageIndex, slotIndex }] : [])),
		);
	}

	private updateTrashTarget(active: boolean) {
		if (active === this.trashActive) return;
		this.trashActive = active;
		this.drawTrashTarget(active);
		this.scheduler?.invalidate();
	}

	private animatePageVacancyScale(location: SlotLocation, targetScale: number) {
		if (location.kind !== "page") return;
		const vacancy = this.pageVacancyViews[location.pageIndex]?.[location.slotIndex];
		if (!vacancy) return;
		const startScale = vacancy.feedbackRoot.scale.x;
		const startedAt = performance.now();
		this.scheduler?.start(
			`vacancy-placeholder-${location.pageIndex}-${location.slotIndex}`,
			(time) => {
				const progress = Math.min(1, (time - startedAt) / 100);
				const scale = startScale + (targetScale - startScale) * cubicOut(progress);
				vacancy.feedbackRoot.scale.set(scale);
				return progress < 1;
			},
		);
	}

	private setPageVacancyScale(location: SlotLocation, targetScale: number) {
		if (location.kind !== "page") return;
		this.scheduler?.stop(`vacancy-placeholder-${location.pageIndex}-${location.slotIndex}`);
		this.pageVacancyViews[location.pageIndex]?.[location.slotIndex]?.feedbackRoot.scale.set(
			targetScale,
		);
	}

	private syncPageSurfaceOwnership() {
		this.pageVacancyViews.forEach((vacancies, pageIndex) => {
			vacancies.forEach((vacancy, slotIndex) => {
				const cell = this.cellViews[pageIndex]?.[slotIndex];
				const detachedByMotion = Boolean(cell && this.slotMotions.get(cell)?.pageBatchDetached);
				const owner = pageSurfaceOwner(cell !== undefined, cell === this.draggedView);
				vacancy.container.visible = owner === "vacancy";
				if (cell && cell !== this.draggedView) {
					cell.brickRoot.visible = detachedByMotion
						? resolveDetachedBrickVisibility(this.theme.interaction.detachedBrick, true)
						: true;
				}
			});
		});
	}

	private setDraggedBrickVisible(show: boolean) {
		const view = this.draggedView;
		if (!view) return;
		this.scheduler?.stop(`drag-brick-${view.item.id}`);
		view.brickRoot.visible = show;
		view.brickRoot.scale.set(show ? 1 : 0);
		this.syncLiveDragBackdrop();
	}

	private setDragSession(next: DragSession | undefined, animated = true) {
		const hadDragSession = this.dragSession !== undefined;
		const previousVisual = this.dragSession?.visual;
		const nextVisual = next?.visual;
		const previousPlaceholder = previousVisual?.placeholder;
		const nextPlaceholder = nextVisual?.placeholder;
		const samePlaceholder =
			previousPlaceholder && nextPlaceholder
				? sameSlot(previousPlaceholder, nextPlaceholder)
				: previousPlaceholder === nextPlaceholder;
		const previousBrickVisible = resolveDetachedBrickVisibility(
			this.theme.interaction.detachedBrick,
			previousVisual?.showDraggedBrick ?? false,
		);
		const nextBrickVisible = resolveDetachedBrickVisibility(
			this.theme.interaction.detachedBrick,
			nextVisual?.showDraggedBrick ?? false,
		);
		const brickVisibilityChanged = previousBrickVisible !== nextBrickVisible;
		const dragLifecycleChanged = hadDragSession !== (next !== undefined);
		const previousDockReplacement = previousVisual?.dockReplacement;
		const nextDockReplacement = nextVisual?.dockReplacement;

		this.dragSession = next;
		this.syncPageSurfaceOwnership();
		if (!samePlaceholder) {
			if (previousPlaceholder) {
				if (animated) this.animatePageVacancyScale(previousPlaceholder, 1);
				else this.setPageVacancyScale(previousPlaceholder, 1);
			}
			if (nextPlaceholder) {
				if (animated) this.animatePageVacancyScale(nextPlaceholder, 0);
				else this.setPageVacancyScale(nextPlaceholder, 0);
			}
		}
		if (brickVisibilityChanged || dragLifecycleChanged) {
			if (animated) this.animateDraggedBrick(nextBrickVisible);
			else this.setDraggedBrickVisible(nextBrickVisible);
		}
		if (previousDockReplacement !== nextDockReplacement) {
			this.renderDockReplacement(previousDockReplacement, nextDockReplacement);
		}
		if (nextPlaceholder) {
			this.app.canvas.dataset.dropSlot = `${nextPlaceholder.pageIndex}:${nextPlaceholder.slotIndex}`;
		} else {
			delete this.app.canvas.dataset.dropSlot;
		}
		this.syncLiveDragBackdrop();
	}

	private animateDraggedBrick(show: boolean) {
		const view = this.draggedView;
		if (!view) return;
		const brickRoot = view.brickRoot;
		if (show && !brickRoot.visible) {
			brickRoot.scale.set(0);
			brickRoot.visible = true;
		}
		const startScale = { x: brickRoot.scale.x, y: brickRoot.scale.y };
		const targetScale = show ? 1 : 0;
		const startedAt = performance.now();
		this.scheduler?.start(`drag-brick-${view.item.id}`, (time) => {
			const progress = Math.min(1, (time - startedAt) / DRAG_BRICK_DURATION_MS);
			const eased = cubicOut(progress);
			brickRoot.scale.set(
				startScale.x + (targetScale - startScale.x) * eased,
				startScale.y + (targetScale - startScale.y) * eased,
			);
			if (progress >= 1 && !show) {
				brickRoot.visible = false;
				this.syncLiveDragBackdrop();
			}
			this.scheduler?.invalidate();
			return progress < 1;
		});
	}

	private animateCellDepth(view: CellView, targetZ: number, durationMs: number) {
		const startZ = view.spatial.position.z;
		const startedAt = performance.now();
		this.scheduler?.start(`cell-lift-${view.item.id}`, (time) => {
			const progress = Math.min(1, (time - startedAt) / durationMs);
			const screenPoint = projectPoint(view.spatial.position, this.layout.camera);
			const z = startZ + (targetZ - startZ) * cubicOut(progress);
			setCellScreenPosition(view, screenPoint, z);
			setCellRenderOrder(view, spatialOrder(z));
			this.scheduler?.invalidate();
			return progress < 1;
		});
	}

	private animateCellPresentationScale(view: CellView, targetScale: number, durationMs: number) {
		const startScale = view.presentationScale;
		const startedAt = performance.now();
		this.scheduler?.start(`cell-presentation-scale-${view.item.id}`, (time) => {
			const progress = Math.min(1, (time - startedAt) / durationMs);
			view.presentationScale = startScale + (targetScale - startScale) * cubicOut(progress);
			syncCellSpatial(view);
			this.scheduler?.invalidate();
			return progress < 1;
		});
	}

	private animateCellLiftSurfaces(view: CellView, targetProgress: number, durationMs: number) {
		this.scheduler?.stop(`cell-lift-surfaces-${view.item.id}`);
		if (!view.liftShadow && !view.liftOverlay) {
			setCellLiftProgress(view, targetProgress);
			return;
		}
		const startProgress = view.liftProgress;
		const startedAt = performance.now();
		this.scheduler?.start(`cell-lift-surfaces-${view.item.id}`, (time) => {
			const progress = Math.min(1, (time - startedAt) / durationMs);
			setCellLiftProgress(
				view,
				startProgress + (targetProgress - startProgress) * cubicOut(progress),
			);
			this.scheduler?.invalidate();
			return progress < 1;
		});
	}

	private animateCellLiftY(
		view: CellView,
		targetY: number,
		durationMs: number,
		onComplete?: () => void,
	) {
		const startY = view.presentationOffset.y;
		const startedAt = performance.now();
		this.scheduler?.start(`cell-lift-y-${view.item.id}`, (time) => {
			const progress = Math.min(1, (time - startedAt) / durationMs);
			view.presentationOffset.y = startY + (targetY - startY) * cubicOut(progress);
			syncCellSpatial(view);
			this.scheduler?.invalidate();
			if (progress >= 1) onComplete?.();
			return progress < 1;
		});
	}

	private stopCellAnimations(view: CellView) {
		this.scheduler?.stop(`cell-lift-${view.item.id}`);
		this.scheduler?.stop(`cell-presentation-scale-${view.item.id}`);
		this.scheduler?.stop(`cell-lift-surfaces-${view.item.id}`);
		this.scheduler?.stop(`cell-touch-down-${view.item.id}`);
		this.scheduler?.stop(`cell-lift-y-${view.item.id}`);
		this.scheduler?.stop(`drag-brick-${view.item.id}`);
		this.scheduler?.stop(`brick-texture-${view.item.id}`);
	}

	private commitPageBrickTextures() {
		const startedAt = performance.now();
		this.cellViews.forEach((views) => {
			views.forEach((view, slotIndex) => {
				if (!view) return;
				const animationName = `brick-texture-${view.item.id}`;
				this.scheduler?.stop(animationName);
				const transition = beginCellBrickTextureTransition(view, slotIndex);
				if (!transition) return;
				this.scheduler?.start(animationName, (time) => {
					const progress = Math.min(
						1,
						(time - startedAt) / ORIGINAL_INTERACTION.brickTextureTransitionDurationMs,
					);
					sampleCellBrickTextureTransition(view, cubicOut(progress));
					return progress < 1;
				});
			});
		});
	}

	private beginDockReplacementPresentation(view: CellView) {
		this.dockReplacementPresentation.set(view, "target");
		// Web painter adaptation of the real-device behavior: the target rises across
		// the page/Dock boundary, so its complete Cell temporarily belongs to the
		// capturable replacement layer. The actively dragged Cell remains above it
		// in the separate drag layer.
		attachCellViewAt(view, this.dockReplacementRoot, 0);
		this.animateCellLiftY(view, ORIGINAL_INTERACTION.dockTargetLiftY, CELL_LIFT_DURATION_MS);
	}

	private returnDockReplacementPresentation(view: CellView) {
		if (this.landingViews.has(view)) {
			this.dockReplacementPresentation.delete(view);
			return;
		}
		this.dockReplacementPresentation.set(view, "returning");
		this.animateCellLiftY(view, 0, CELL_LIFT_DURATION_MS, () => {
			if (this.dockReplacementPresentation.get(view) !== "returning") return;
			this.dockReplacementPresentation.delete(view);
			if (this.findViewLocation(view)?.kind !== "dock") return;
			attachCellView(view, this.dockRoot);
			this.scheduler?.invalidate();
		});
	}

	private renderDockReplacement(previousSlot: number | undefined, nextSlot: number | undefined) {
		const previous = previousSlot === undefined ? undefined : this.dockCellViews[previousSlot];
		const target = nextSlot === undefined ? undefined : this.dockCellViews[nextSlot];
		if (previous && previous !== target && previous !== this.draggedView) {
			this.returnDockReplacementPresentation(previous);
		}
		if (target && target !== this.draggedView) {
			this.beginDockReplacementPresentation(target);
			this.app.canvas.dataset.dockSwapTarget = String(nextSlot);
		} else {
			delete this.app.canvas.dataset.dockSwapTarget;
		}
	}

	private isTrashPoint(point: Point) {
		return isPointInTrashReaction(
			point,
			this.trashRoot.x,
			this.layout.mode.trash,
			this.layout.viewport.height,
			this.layout.viewport.width,
		);
	}

	private createPage(items: readonly PageSlot<LauncherItem>[], pageIndex: number) {
		const screenUnlockShadowRenderer = this.screenUnlockShadowRenderer;
		const screenUnlockShadow = screenUnlockShadowRenderer
			? {
					color: this.theme.tokens.unlock.cellShadowInitialColor,
					renderer: screenUnlockShadowRenderer,
				}
			: undefined;
		const page = new Container();
		page.sortableChildren = true;
		const brickLayer = new Container();
		const contentLayer = new Container();
		page.addChild(brickLayer, contentLayer);
		const affineRoot = new Container();
		affineRoot.pivot.set(this.pageMotionSurface.center.x, this.pageMotionSurface.center.y);
		affineRoot.addChild(page);
		this.pageViews.push(page);
		this.pageAffineRoots.push(affineRoot);
		this.pageBrickLayers.push(brickLayer);
		this.pageContentLayers.push(contentLayer);
		this.pagesRoot.addChild(affineRoot);

		const vacancies = Array.from({ length: this.layout.mode.capacity }, (_, index) => {
			const vacancy = createPageVacancyView(
				this.layout,
				this.modeAssets.pageBricks,
				index,
				this.themeSurfaceRenderer,
				screenUnlockShadow,
			);
			(this.pageUnlockDepthCompositionActive ? page : brickLayer).addChild(vacancy.container);
			return vacancy;
		});
		this.pageVacancyViews.push(vacancies);

		const views = Array.from({ length: this.layout.mode.capacity }, (_, index) => {
			const item = items[index];
			if (item === undefined) return undefined;
			const view = this.createCell(item, index, {
				screenUnlockShadow: screenUnlockShadowRenderer !== undefined,
			});
			this.styleViewForLocation(view, { kind: "page", pageIndex, slotIndex: index });
			return view;
		});
		this.cellViews.push(views);
		for (const view of views) {
			if (!view) continue;
			if (this.pageUnlockDepthCompositionActive) attachCellView(view, page);
			else attachCellView(view, contentLayer, brickLayer);
		}
		this.syncPageSurfaceOwnership();
		this.syncPageMotion();
	}

	/**
	 * Original SMEngine Cells share render queue 1 with depth testing during
	 * unlock. Pixi has no equivalent cross-parent depth buffer, so the unlock
	 * phase temporarily keeps each complete brick/content pair on the same
	 * sortable page. Normal PageView batching is restored when unlock finishes.
	 */
	private setPageUnlockDepthComposition(active: boolean) {
		if (active === this.pageUnlockDepthCompositionActive) return;
		this.pageUnlockDepthCompositionActive = active;
		this.pageViews.forEach((page, pageIndex) => {
			const brickLayer = this.pageBrickLayers[pageIndex]!;
			const contentLayer = this.pageContentLayers[pageIndex]!;
			for (const vacancy of this.pageVacancyViews[pageIndex]!) {
				(active ? page : brickLayer).addChild(vacancy.container);
			}
			for (const view of this.cellViews[pageIndex]!) {
				if (!view) continue;
				if (active) attachCellView(view, page);
				else attachCellView(view, contentLayer, brickLayer);
			}
		});
	}

	private releaseScreenUnlockShadows() {
		const renderer = this.screenUnlockShadowRenderer;
		if (!renderer) return;
		renderer.destroy();
		this.screenUnlockShadowRenderer = undefined;
		for (const pageCells of this.cellViews) {
			for (const view of pageCells) {
				if (view) view.screenUnlockShadow = undefined;
			}
		}
		for (const vacancies of this.pageVacancyViews) {
			for (const vacancy of vacancies) vacancy.screenUnlockShadow = undefined;
		}
	}

	private pageMotionTimeline(): PageMotionTimeline {
		const snapshot = this.actor.getSnapshot();
		if (this.programmaticPageTimeline) return this.programmaticPageTimeline;
		if (snapshot.matches({ pager: "settling" })) {
			const timeline = this.settlePageTimeline;
			if (!timeline) {
				return {
					phase: "settling",
					progress: 0,
					fromOffset: snapshot.context.pageOffset,
					toOffset: -snapshot.context.targetPage * this.layout.viewport.width,
				};
			}
			return {
				phase: "settling",
				progress: Math.min(
					1,
					Math.max(0, (performance.now() - timeline.startedAt) / timeline.durationMs),
				),
				fromOffset: timeline.fromOffset,
				toOffset: timeline.toOffset,
			};
		}
		if (snapshot.matches({ pager: "tracking" })) return { phase: "tracking" };
		return { phase: "idle" };
	}

	private syncPageMotion(pageOffset = this.actor.getSnapshot().context.pageOffset) {
		const pageMotionRenderer = this.pageMotionRenderer;
		if (!pageMotionRenderer) return;
		const snapshot = this.actor.getSnapshot();
		const timeline = this.pageMotionTimeline();
		if (this.pageMotionEffectRun) {
			this.pageMotionEffectState = this.pageMotionEffectRun.sample({
				pageOffset,
				pageStride: this.layout.viewport.width,
				gestureOrigin: this.pointerStart,
				timeMs:
					timeline.phase === "tracking"
						? (snapshot.context.pointerSamples.at(-1)?.time ?? performance.now())
						: performance.now(),
				timeline,
			});
		}
		const frame = this.pageMotionStrategy.sample({
			camera: this.layout.camera,
			pageCount: this.pageViews.length,
			anchorPageIndex: snapshot.context.pageIndex,
			pageOffset,
			pageStride: this.layout.viewport.width,
			gestureOrigin: this.pointerStart,
			surface: this.pageMotionSurface,
			slots: this.pageMotionSlots,
			appearance: this.theme.tokens.pageMotion,
			horizontalSinkDepth: this.pageSinkDepthZ,
			timeline,
			effectState: this.pageMotionEffectState,
		});
		pageMotionRenderer.apply(frame);
		this.currentPageMotionFrame = frame;
		// Closing is the one phase where Launcher paging and the application cube
		// intentionally coexist. Retarget from the same total PageMotionFrame that
		// was just presented, including projective page/slot backends whose hidden
		// affine Cell tree no longer represents the on-screen source.
		this.applyAppLaunchFrame();
		this.pagesViewport.zIndex = desktopPageRenderQueue(
			snapshot.matches({ intro: "playing" }),
			frame.requirements.pageOverflow === "over-chrome",
		);
		this.app.canvas.dataset.pageEffect = frame.effectId;
		if (timeline.phase === "idle") {
			this.pageMotionEffectRun = undefined;
			this.pageMotionEffectState = undefined;
		}
	}

	private prewarmPageMotion() {
		this.pageMotionRenderer?.prewarm(this.pageMotionStrategy.prewarmRequirements);
	}

	private beginPageMotionEffectRun(timeMs: number) {
		const snapshot = this.actor.getSnapshot();
		const initial = {
			pageOffset: snapshot.context.pageOffset,
			pageStride: this.layout.viewport.width,
			gestureOrigin: { ...this.pointerStart },
			timeMs,
			timeline: { phase: "tracking" } as const,
		};
		this.pageMotionEffectRun = this.pageMotionStrategy.createEffectRun?.(
			initial,
			this.pageMotionEffectState,
		);
		this.pageMotionEffectState = this.pageMotionEffectRun?.sample(initial);
	}

	private createCell(
		item: LauncherItem,
		index: number,
		options: Readonly<{
			contentMetrics?: Readonly<CellContentMetrics>;
			brickSurface?: "page" | "none";
			screenUnlockShadow?: boolean;
		}> = {},
	): CellView {
		if (options.screenUnlockShadow && !this.screenUnlockShadowRenderer) {
			throw new Error("Screen unlock shadow renderer is not initialized");
		}
		return createCellView(item, index, this.theme, this.modeAssets, this.layout, {
			contentMetrics: options.contentMetrics,
			brickSurface: options.brickSurface,
			icons: this.iconTextures,
			screenUnlockShadowRenderer: options.screenUnlockShadow
				? this.screenUnlockShadowRenderer
				: undefined,
			sensedIconShadowRenderer: this.sensedIconShadowRenderer,
			searchMagnifierRenderer: this.searchMagnifierRenderer,
			showAppName: this.showAppNames,
			surfaceRenderer: this.themeSurfaceRenderer,
		});
	}

	private get iconTextures() {
		const renderer = this.themeIconRenderer;
		if (!renderer) throw new Error("Theme icons are not initialized");
		return renderer;
	}

	private createDock() {
		const surfaceRenderer = this.themeSurfaceRenderer;
		if (!surfaceRenderer) throw new Error("Theme surfaces are not initialized");
		this.dockSurface = surfaceRenderer.create(
			this.modeAssets.dockBackground,
			this.layout.viewport.width,
			this.layout.dockHeight,
		);
		this.dockSurface.root.position.set(
			this.layout.viewport.width / 2,
			this.layout.dockTop + this.layout.dockHeight / 2,
		);
		this.dockSurface.root.zIndex = -1;
		this.dockBackground = this.dockSurface.foreground;
		this.dockRoot.sortableChildren = true;
		this.dockRoot.addChild(this.dockSurface.root);

		initialDockApps.forEach((item, index) => {
			const view = this.createCell(item, index);
			const center = dockCellCenter(this.layout, index, initialDockApps.length);
			setCellPosition(view, center, 0);
			this.styleViewForLocation(view, { kind: "dock", slotIndex: index });
			this.dockCellViews.push(view);
			attachCellView(view, this.dockRoot);
		});
	}

	private styleViewForLocation(view: CellView, location: SlotLocation) {
		styleCellViewForLocation(view, location, view === this.draggedView);
	}

	private applyScreenDepth(
		container: Container,
		point: Readonly<{ x: number; y: number }>,
		depthScale: number,
	) {
		let node = this.overlaySpatialNodes.get(container);
		if (!node) {
			node = {
				position: { x: point.x, y: point.y, z: 0 },
				scale: 1,
				rotation: { x: 0, y: 0, z: 0 },
			};
			this.overlaySpatialNodes.set(container, node);
		}
		node.position = unprojectPoint(
			point,
			depthForPerspectiveScale(depthScale, this.layout.camera),
			this.layout.camera,
		);
		applySpatialNode(container, node, this.layout.camera);
	}

	private createDots() {
		this.desktopDots = createPageDots(
			this.pageItems.length,
			this.layout.desktopDotY,
			this.theme.assets.pageDots,
			this.layout,
		);
		setPageDotsAlpha(this.desktopDots, this.desktopDotsAlpha);
		this.dotsRoot.addChild(this.desktopDots.root);
	}

	private rebuildDots() {
		this.scheduler?.stop("desktop-dot-slide");
		this.desktopDotSlideTimeline = undefined;
		this.desktopDotOffset = this.actor.getSnapshot().context.pageOffset;
		for (const child of this.dotsRoot.removeChildren()) child.destroy();
		this.desktopDots = undefined;
		this.dotDepthZ = 0;
		this.createDots();
		this.syncDots(this.desktopDotOffset);
	}

	private appendEmptyPage() {
		const pageIndex = this.pageItems.length;
		const page = createPageSlots<LauncherItem>([], this.layout.mode.capacity);
		this.pageItems.push(page);
		this.markSemanticStructureChanged();
		this.createPage(page, pageIndex);
		this.actor.send({ type: "SET_PAGE_COUNT", pageCount: this.pageItems.length });
		this.rebuildDots();
		this.app.canvas.dataset.pageCount = String(this.pageItems.length);
		this.scheduler?.invalidate();
	}

	private ensureDesktopDragTrailingPage() {
		if (!this.desktopDragActive || pageItemCount(this.pageItems.at(-1)) === 0) return;
		this.appendEmptyPage();
	}

	private trimTrailingEmptyPages() {
		const originalPageCount = this.pageItems.length;
		const keptIndices = this.pageItems
			.map((page, index) => ({ index, keep: pageItemCount(page) > 0 }))
			.filter(({ keep }) => keep)
			.map(({ index }) => index);
		if (keptIndices.length === 0) keptIndices.push(0);
		if (keptIndices.length === originalPageCount) return;

		const currentPage = this.actor.getSnapshot().context.pageIndex;
		const contentPage = keptIndices.includes(currentPage)
			? currentPage
			: (keptIndices.filter((index) => index < currentPage).at(-1) ?? keptIndices[0]!);
		const nextPageIndex = keptIndices.indexOf(contentPage);
		const kept = new Set(keptIndices);
		this.pageViews.forEach((page, index) => {
			if (kept.has(index)) return;
			this.pageSpatialNodes.delete(page);
			const affineRoot = this.pageAffineRoots[index]!;
			affineRoot.removeFromParent();
			affineRoot.destroy({ children: true });
		});
		this.pageItems = keptIndices.map((index) => this.pageItems[index]!);
		this.markSemanticStructureChanged();
		this.cellViews = keptIndices.map((index) => this.cellViews[index]!);
		this.pageVacancyViews.splice(
			0,
			this.pageVacancyViews.length,
			...keptIndices.map((index) => this.pageVacancyViews[index]!),
		);
		this.pageViews.splice(
			0,
			this.pageViews.length,
			...keptIndices.map((index) => this.pageViews[index]!),
		);
		this.pageAffineRoots.splice(
			0,
			this.pageAffineRoots.length,
			...keptIndices.map((index) => this.pageAffineRoots[index]!),
		);
		this.pageBrickLayers.splice(
			0,
			this.pageBrickLayers.length,
			...keptIndices.map((index) => this.pageBrickLayers[index]!),
		);
		this.pageContentLayers.splice(
			0,
			this.pageContentLayers.length,
			...keptIndices.map((index) => this.pageContentLayers[index]!),
		);
		this.actor.send({
			type: "SET_PAGE_COUNT",
			pageCount: this.pageItems.length,
			pageIndex: nextPageIndex,
		});
		this.syncPageMotion();
		this.rebuildDots();
		this.app.canvas.dataset.pageCount = String(this.pageItems.length);
		this.scheduler?.invalidate();
	}

	private startIntro() {
		const startedAt = performance.now();
		const durationMs = unlockDurationMs(this.layout.mode.id);
		this.scheduler?.start("intro", (time) => {
			const elapsedMs = time - startedAt;
			this.actor.send({ type: "INTRO_FRAME", elapsedMs });
			if (elapsedMs >= durationMs) {
				this.actor.send({ type: "INTRO_FINISHED" });
				return false;
			}
			return true;
		});
	}

	private startSettle() {
		const snapshot = this.actor.getSnapshot();
		const startedAt = performance.now();
		const timeline = {
			fromOffset: snapshot.context.pageOffset,
			toOffset: -snapshot.context.targetPage * this.layout.viewport.width,
			startedAt,
			durationMs: this.pageMotionStrategy.settleDurationMs,
		};
		this.settlePageTimeline = timeline;
		this.startDesktopDotSlide(timeline.toOffset, startedAt);

		this.scheduler?.start("pager-settle", (time) => {
			const progress = Math.min(1, (time - timeline.startedAt) / timeline.durationMs);
			const eased = cubicOut(progress);
			this.actor.send({
				type: "SETTLE_FRAME",
				offset: timeline.fromOffset + (timeline.toOffset - timeline.fromOffset) * eased,
			});
			if (progress >= 1) {
				this.settlePageTimeline = undefined;
				// Release the timeline owner before the actor publishes its idle
				// snapshot, so render and semantic consumers observe one final state.
				this.actor.send({ type: "SETTLE_DONE" });
				this.animatePagePagingDepth(false);
				return false;
			}
			return true;
		});
	}

	private syncState() {
		const snapshot = this.actor.getSnapshot();
		this.pagesViewport.zIndex = desktopPageRenderQueue(snapshot.matches({ intro: "playing" }));
		this.pagesRoot.x = 0;
		this.syncPageMotion(snapshot.context.pageOffset);
		this.syncPageSurfaceOwnership();
		if (this.folderSession) {
			if (this.folderItemsRoot) this.folderItemsRoot.x = this.folderSession.pager.pageOffset;
			if (this.folderDots) {
				syncPageDots(
					this.folderDots,
					this.folderSession.pager.pageOffset,
					this.layout.folder.pageStride,
				);
			}
			this.applyFolderTransition(this.folderSession.visual);
		}
		const unlockFrame = sampleUnlockFrame(this.layout.mode.id, snapshot.context.introElapsedMs);
		const unlockTheme = this.theme.tokens.unlock;
		const unlockModeTheme = unlockTheme.modes[this.layout.mode.id];
		const unlockDepths = unlockFrame.cells.map(({ scale }) =>
			depthForPerspectiveScale(scale, this.layout.camera),
		);
		const unlockShadowEdges =
			!unlockFrame.complete && this.screenUnlockShadowRenderer
				? unlockDepths.map((_, index) =>
						screenUnlockShadowEdges(
							unlockDepths,
							index,
							this.layout.mode.columns,
							this.layout.cellWidth,
						),
					)
				: undefined;
		this.setPageUnlockDepthComposition(!unlockFrame.complete);

		this.cellViews.forEach((pageCells, pageIndex) => {
			pageCells.forEach((view, index) => {
				if (!view) return;
				const unlock = unlockFrame.cells[index]!;
				syncCellSpatial(view);
				const pageZ = this.pageSpatialNodes.get(this.pageViews[pageIndex]!)?.position.z ?? 0;
				const worldCenter = pageCellCenterInViewport(
					this.layout,
					Math.max(0, pageIndex),
					index,
					snapshot.context.pageOffset,
				);
				applyRelativeDepth(
					view.unlockRoot,
					worldCenter,
					pageZ,
					unlockDepths[index]!,
					1,
					this.layout.camera,
				);
				applyRelativeDepth(
					view.brickUnlockRoot,
					worldCenter,
					pageZ,
					unlockDepths[index]!,
					1,
					this.layout.camera,
				);
				setCellRenderOrder(view, spatialOrder(unlockDepths[index]!));
				if (unlockShadowEdges) view.screenUnlockShadow?.update(unlockShadowEdges[index]!, true);
				const tint = unlockModulationTint(unlock, unlockModeTheme.cellInitialColors[index]!);
				view.unlockRoot.tint = tint;
				view.brickUnlockRoot.tint = tint;
			});
		});
		this.pageVacancyViews.forEach((vacancies) => {
			vacancies.forEach((vacancy, index) => {
				const unlock = unlockFrame.cells[index]!;
				applyRelativeDepth(
					vacancy.unlockRoot,
					pageCellCenterInViewport(
						this.layout,
						this.pageVacancyViews.indexOf(vacancies),
						index,
						snapshot.context.pageOffset,
					),
					this.pageSinkDepthZ,
					unlockDepths[index]!,
					1,
					this.layout.camera,
				);
				vacancy.container.zIndex = spatialOrder(unlockDepths[index]!);
				if (unlockShadowEdges) vacancy.screenUnlockShadow?.update(unlockShadowEdges[index]!, true);
				vacancy.unlockRoot.tint = unlockModulationTint(
					unlock,
					unlockModeTheme.cellInitialColors[index]!,
				);
			});
		});

		for (const view of this.dockCellViews) {
			syncCellSpatial(view);
			view.unlockRoot.position.set(0);
			view.unlockRoot.scale.set(1);
			view.unlockRoot.tint = 0xffffff;
			view.brickUnlockRoot.position.set(0);
			view.brickUnlockRoot.scale.set(1);
			view.brickUnlockRoot.tint = 0xffffff;
		}
		for (const view of this.folderCells()) {
			if (this.folderSession?.phase === "open") {
				syncCellSpatial(view);
			}
		}
		applyViewportPlaneDepth(
			this.dockRoot,
			depthForPerspectiveScale(unlockFrame.dock.scale, this.layout.camera),
			this.layout.camera,
		);
		this.dockRoot.tint = unlockModulationTint(unlockFrame.dock, unlockModeTheme.dockInitialColor);
		if (this.dockSurface)
			this.dockSurface.root.tint = rgbTint(
				interpolateRgb(
					unlockModeTheme.dockInitialColor,
					[1, 1, 1],
					unlockFrame.dockSurfaceColorProgress,
				),
			);
		applyViewportPlaneDepth(
			this.backgroundRoot,
			depthForPerspectiveScale(unlockFrame.background.scale, this.layout.camera),
			this.layout.camera,
		);
		this.backgroundRoot.tint = unlockFrame.complete
			? 0xffffff
			: rgbTint(
					interpolateRgb(
						unlockTheme.backgroundInitialColor,
						unlockTheme.backgroundTargetColor,
						unlockFrame.backgroundColorProgress,
					),
				);
		if (this.systemBarsView) {
			applyViewportPlaneDepth(
				this.systemBarsView.statusBarRoot,
				depthForPerspectiveScale(unlockFrame.statusBar.scale, this.layout.camera),
				this.layout.camera,
			);
			this.systemBarsView.statusBarRoot.tint = unlockModulationTint(
				unlockFrame.statusBar,
				[1, 1, 1],
			);
			if (this.systemBarsView.navigationBarRoot) {
				applyViewportPlaneDepth(
					this.systemBarsView.navigationBarRoot,
					depthForPerspectiveScale(unlockFrame.navigationBar.scale, this.layout.camera),
					this.layout.camera,
				);
				this.systemBarsView.navigationBarRoot.tint = unlockModulationTint(
					unlockFrame.navigationBar,
					[1, 1, 1],
				);
			}
		}
		if (unlockFrame.complete) this.releaseScreenUnlockShadows();
		if (!this.desktopDotSlideTimeline) this.desktopDotOffset = snapshot.context.pageOffset;
		this.syncDots(this.desktopDotOffset);
		this.app.canvas.dataset.pageOffset = snapshot.context.pageOffset.toFixed(2);
		this.app.canvas.dataset.pageIndex = String(snapshot.context.pageIndex);
		this.app.canvas.dataset.pageCount = String(snapshot.context.pageCount);
		this.app.canvas.dataset.introElapsed = snapshot.context.introElapsedMs.toFixed(2);
		this.app.canvas.dataset.order = this.pageItems[snapshot.context.pageIndex]!.filter(
			(item): item is LauncherItem => item !== undefined,
		)
			.map((item) => item.id)
			.join(",");
		this.app.canvas.dataset.pagesOrder = this.pageItems
			.map((page) => page.map((item) => item?.id ?? "_").join(","))
			.join("|");
		this.app.canvas.dataset.dockOrder = this.dockItems.map((item) => item.id).join(",");
		this.publishSemanticProjection(snapshot);
		this.scheduler?.invalidate();
	}

	private semanticInteractionPhase(
		snapshot: LauncherActorSnapshot,
	): LauncherSemanticInteractionPhase {
		if (snapshot.matches({ intro: "playing" })) return "starting";
		if (this.folderSession && this.folderSession.phase !== "open") {
			return "folder-transition";
		}
		// Pointer ownership ends before a moving Cell has necessarily landed.
		// Keep semantic commands locked until the drag transaction releases both
		// its model session and moving view; a delete releases them immediately.
		if (this.pointerMode === "dragging" || this.dragSession || this.draggedView) {
			return "dragging";
		}
		const desktopSettle = this.settlePageTimeline;
		const desktopSettleMoves =
			desktopSettle !== undefined && desktopSettle.fromOffset !== desktopSettle.toOffset;
		if (
			this.programmaticPageTarget !== undefined ||
			this.folderPageSettleTarget !== undefined ||
			this.pointerMode === "paging" ||
			desktopSettleMoves
		) {
			return "paging";
		}
		// The desktop actor enters `tracking` on every POINTER_DOWN, before the
		// horizontal slop grants paging ownership. Candidate taps/long presses and
		// zero-distance settles therefore remain semantically idle.
		return "idle";
	}

	private applicationObscuresLauncherSemantics() {
		const phase = this.appLaunchController?.frame.phase;
		return phase === "opening" || phase === "app";
	}

	private publishSemanticProjection(snapshot?: LauncherActorSnapshot) {
		if (!this.onSemanticProjection || this.destroyed || !this.viewportTransform) return;
		snapshot ??= this.actor.getSnapshot();
		const interactionPhase = this.semanticInteractionPhase(snapshot);
		const applicationObscured = this.applicationObscuresLauncherSemantics();

		const folderSession = this.folderSession;
		// This key deliberately contains only a scene-owned structure revision
		// and scalar state. `syncState()` runs on animation frames, so walking and
		// concatenating every item here would turn a stable semantic projection
		// into per-frame O(items) work.
		const inputKey = `${this.semanticStructureRevision}|${snapshot.context.pageIndex}|${snapshot.context.pageCount}|${interactionPhase}|${Number(applicationObscured)}|${Number(this.showAppNames)}|${folderSession?.folder.id ?? "-"}|${folderSession?.pager.pageIndex ?? -1}|${folderSession?.pager.pageCount ?? 0}|${folderSession?.phase ?? "-"}`;
		if (inputKey !== this.semanticInputKey || !this.semanticSnapshot) {
			const folder = folderSession
				? {
						folder: folderSession.folder,
						itemPages: folderSession.itemPages,
						pageIndex: folderSession.pager.pageIndex,
						phase: folderSession.phase,
					}
				: undefined;
			const input: LauncherSemanticSnapshotInput = {
				pages: this.pageItems,
				pageIndex: snapshot.context.pageIndex,
				dock: this.dockItems,
				folder,
				interactionPhase,
				applicationObscured,
				visualAppNamesShown: this.showAppNames,
			};
			this.semanticSnapshot = createLauncherSemanticSnapshot(input, this.semanticSnapshot);
			this.semanticInputKey = inputKey;
		}

		const transform = this.viewportTransform;
		const layoutKey = `${this.dockItems.length}|${transform.scale}|${transform.x}|${transform.y}`;
		if (layoutKey !== this.semanticDomLayoutKey || !this.semanticDomLayout) {
			this.semanticDomLayout = createLauncherDomLayout(
				this.layout,
				this.dockItems.length,
				transform,
			);
			this.semanticDomLayoutKey = layoutKey;
		}

		if (
			this.semanticSnapshot === this.publishedSemanticSnapshot &&
			this.semanticDomLayout === this.publishedSemanticDomLayout
		) {
			return;
		}
		this.publishedSemanticSnapshot = this.semanticSnapshot;
		this.publishedSemanticDomLayout = this.semanticDomLayout;
		this.onSemanticProjection({
			snapshot: this.semanticSnapshot,
			layout: this.semanticDomLayout,
		});
	}

	private markSemanticStructureChanged() {
		this.semanticStructureRevision += 1;
	}

	private syncDots(offset: number) {
		if (!this.desktopDots) return;
		syncPageDots(this.desktopDots, offset, this.layout.viewport.width, this.dotDepthZ);
	}

	private startDesktopDotSlide(toOffset: number, startedAt: number) {
		const timeline = {
			run: { fromOffset: this.desktopDotOffset, toOffset },
			startedAt,
		};
		this.desktopDotSlideTimeline = timeline;
		if (!this.scheduler) {
			this.desktopDotOffset = toOffset;
			this.desktopDotSlideTimeline = undefined;
			return;
		}
		this.scheduler.start("desktop-dot-slide", (time) => {
			if (this.desktopDotSlideTimeline !== timeline) return false;
			const sample = samplePageDotSlide(timeline.run, time - timeline.startedAt);
			this.desktopDotOffset = sample.offset;
			this.syncDots(this.desktopDotOffset);
			if (!sample.complete) return true;
			this.desktopDotSlideTimeline = undefined;
			this.animateDotPagingDepth(false);
			return false;
		});
	}

	private stopDesktopDotSlide(offset: number) {
		const wasActive = this.desktopDotSlideTimeline !== undefined;
		this.scheduler?.stop("desktop-dot-slide");
		this.desktopDotSlideTimeline = undefined;
		this.desktopDotOffset = offset;
		this.syncDots(offset);
		return wasActive;
	}

	private pageDotsAlpha(scope: "desktop" | "folder") {
		return scope === "desktop" ? this.desktopDotsAlpha : this.folderDotsAlpha;
	}

	private setPageDotsVisibilityAlpha(scope: "desktop" | "folder", alpha: number) {
		if (scope === "desktop") {
			this.desktopDotsAlpha = alpha;
			if (this.desktopDots) setPageDotsAlpha(this.desktopDots, alpha);
			return;
		}
		this.folderDotsAlpha = alpha;
		if (!this.folderDots) return;
		setPageDotsAlpha(this.folderDots, alpha);
		if (this.folderSession?.phase !== "open") this.folderDots.root.visible = false;
	}

	private animatePageDotsVisibility(scope: "desktop" | "folder", phase: PageDotsVisibilityPhase) {
		const currentAlpha = this.pageDotsAlpha(scope);
		if (phase === "retiring" && currentAlpha <= 0) {
			this.resetPageDotsVisibility(scope);
			return;
		}
		if (phase === "appearing" && currentAlpha >= 1) {
			this.scheduler?.stop(`${scope}-dots-visibility`);
			return;
		}
		const run = beginPageDotsVisibility(currentAlpha, phase);
		const startedAt = performance.now();
		this.scheduler?.start(`${scope}-dots-visibility`, (time) => {
			const sample = samplePageDotsVisibility(run, time - startedAt);
			this.setPageDotsVisibilityAlpha(scope, sample.alpha);
			return !sample.complete;
		});
	}

	private resetPageDotsVisibility(scope: "desktop" | "folder") {
		this.scheduler?.stop(`${scope}-dots-visibility`);
		this.setPageDotsVisibilityAlpha(scope, 0);
	}

	private animateDotDepth(targetZ: number) {
		const startZ = this.dotDepthZ;
		const startedAt = performance.now();
		this.scheduler?.start("dot-depth", (time) => {
			const progress = Math.min(
				1,
				(time - startedAt) / ORIGINAL_PAGE_DOTS_VISIBILITY.dotDepthDurationMs,
			);
			this.dotDepthZ = startZ + (targetZ - startZ) * cubicOut(progress);
			this.syncDots(this.desktopDotOffset);
			return progress < 1;
		});
	}

	private animatePageSinkDepth(targetZ: number, durationMs: number) {
		const startZ = this.pageSinkDepthZ;
		const startedAt = performance.now();
		this.scheduler?.start("page-depth", (time) => {
			const progress = Math.min(1, (time - startedAt) / durationMs);
			this.pageSinkDepthZ = startZ + (targetZ - startZ) * cubicOut(progress);
			this.syncPageMotion();
			return progress < 1;
		});
	}

	private clearPageSinkDepth() {
		this.scheduler?.stop("page-depth");
		const pageChanged = this.pageSinkDepthZ !== 0;
		this.pageSinkDepthZ = 0;
		return pageChanged;
	}

	private animateDotPagingDepth(engaged: boolean) {
		this.animatePageDotsVisibility("desktop", engaged ? "appearing" : "retiring");
		const target = pagingDepthScales(this.pageMotionStrategy.depthFeedback, engaged);
		this.animateDotDepth(depthForPerspectiveScale(target.dot, this.layout.camera));
	}

	private animatePagePagingDepth(engaged: boolean) {
		const target = pagingDepthScales(this.pageMotionStrategy.depthFeedback, engaged);
		if (this.pageMotionStrategy.depthFeedback === "none") {
			if (this.clearPageSinkDepth() && this.pageViews.length > 0) this.syncPageMotion();
			return;
		}
		this.animatePageSinkDepth(
			depthForPerspectiveScale(target.page, this.layout.camera),
			engaged ? ORIGINAL_INTERACTION.pageSinkDurationMs : ORIGINAL_INTERACTION.pageRiseDurationMs,
		);
	}

	private animatePagingDepth(engaged: boolean) {
		this.animateDotPagingDepth(engaged);
		this.animatePagePagingDepth(engaged);
	}

	private observeSize(host: HTMLElement) {
		const resize = () => {
			const viewport = launcherRendererViewport(
				host.clientWidth,
				host.clientHeight,
				this.layout.viewport,
				this.renderResolution,
			);
			this.app.renderer.resize(
				viewport.hostWidth,
				viewport.hostHeight,
				viewport.rendererResolution,
			);
			const transform = viewport.transform;
			this.viewportTransform = transform;
			this.designRoot.position.set(transform.x, transform.y);
			this.designRoot.scale.set(transform.scale);
			this.app.canvas.dataset.renderRaster = `${viewport.outputRaster.width}x${viewport.outputRaster.height}`;
			this.sensedIconShadowRenderer?.setViewportTransform(transform);
			this.publishSemanticProjection();
			this.scheduler?.invalidate();
		};

		this.resizeObserver = new ResizeObserver(resize);
		this.resizeObserver.observe(host);
		resize();
	}

	private bindInput() {
		const canvas = this.app.canvas;
		canvas.addEventListener("pointerdown", this.onPointerDown);
		canvas.addEventListener("pointermove", this.onPointerMove);
		canvas.addEventListener("pointerup", this.onPointerUp);
		canvas.addEventListener("pointercancel", this.onPointerCancel);
	}

	private unbindInput() {
		const canvas = this.app.canvas;
		canvas?.removeEventListener("pointerdown", this.onPointerDown);
		canvas?.removeEventListener("pointermove", this.onPointerMove);
		canvas?.removeEventListener("pointerup", this.onPointerUp);
		canvas?.removeEventListener("pointercancel", this.onPointerCancel);
	}

	private localPoint(event: PointerEvent): Point {
		const bounds = this.app.canvas.getBoundingClientRect();
		const transform = fitDesignViewport(bounds.width, bounds.height, this.layout.viewport);
		return {
			x: (event.clientX - bounds.left - transform.x) / transform.scale,
			y: (event.clientY - bounds.top - transform.y) / transform.scale,
		};
	}

	private isPointInsideOpenFolder(point: Readonly<Point>) {
		if (!this.folderSession) return false;
		return isPointInOpenFolderInput(
			point,
			folderOpenInputBounds(this.theme.assets.folder, this.layout.folder),
		);
	}

	private hitTest(point: Point): HitTarget | undefined {
		const folderPolicy = folderInputPolicy(this.folderSession?.phase);
		if (folderPolicy.hitScope === "none") return undefined;
		if (folderPolicy.hitScope === "children") {
			const pageIndex = this.folderSession
				? beginFolderPageDrag(this.folderSession.pager).pageIndex
				: undefined;
			const slotIndex = pointToFolderCellIndex(point, this.layout.folder);
			const view =
				pageIndex === undefined || slotIndex === undefined
					? undefined
					: this.folderChildPages[pageIndex]?.[slotIndex];
			return view && pageIndex !== undefined && slotIndex !== undefined
				? { kind: "folder-child", pageIndex, slotIndex, view }
				: undefined;
		}
		if (folderPolicy.hitScope === "source") return this.hitTestClosingFolderSource(point);

		const snapshot = this.actor.getSnapshot();
		const pageIndex = snapshot.context.pageIndex;
		const cellIndex = pointToCellIndex(this.layout, point);
		const pageView = cellIndex === undefined ? undefined : this.cellViews[pageIndex]?.[cellIndex];
		if (pageView && cellIndex !== undefined) {
			return { kind: "page", pageIndex, slotIndex: cellIndex, view: pageView };
		}

		const dockIndex = pointToDockIndex(this.layout, point, this.dockCellViews.length);
		const dockView = dockIndex === undefined ? undefined : this.dockCellViews[dockIndex];
		if (dockView && dockIndex !== undefined) {
			return { kind: "dock", slotIndex: dockIndex, view: dockView };
		}

		return undefined;
	}

	private hitTestClosingFolderSource(point: Point): PageHitTarget | DockHitTarget | undefined {
		const session = this.folderSession;
		if (!session || session.phase !== "closing") return undefined;
		const center = this.slotCenter(session.origin);
		if (
			!isPointInClosingFolderSource(
				this.layout,
				point,
				center,
				session.origin.kind,
				this.dockCellViews.length,
			)
		) {
			return undefined;
		}
		return session.origin.kind === "dock"
			? { kind: "dock", slotIndex: session.origin.slotIndex, view: session.sourceView }
			: {
					kind: "page",
					pageIndex: session.origin.pageIndex,
					slotIndex: session.origin.slotIndex,
					view: session.sourceView,
				};
	}

	private setPressed(target: HitTarget | undefined, pressed: boolean) {
		if (!target) return;
		const view = target.view;
		const shade = view.touchDownShade;
		const animationName = `cell-touch-down-${view.item.id}`;
		this.scheduler?.stop(animationName);
		view.iconScale = pressed ? ORIGINAL_INTERACTION.pressedIconScale : 1;
		const pressFeedback = this.theme.interaction.pressFeedback;
		if (pressFeedback.kind === "content-tint") {
			shade.visible = false;
			shade.alpha = ORIGINAL_INTERACTION.pressedShadeAlpha;
			const startMultiplier = (view.content.tint & 0xff) / 0xff;
			const targetMultiplier = pressed ? pressFeedback.multiplier : 1;
			const applyMultiplier = (multiplier: number) => {
				const channel = Math.round(Math.max(0, Math.min(1, multiplier)) * 0xff);
				const tint = (channel << 16) | (channel << 8) | channel;
				view.content.tint = tint;
				view.label.tint = tint;
			};
			if (pressed && this.scheduler) {
				const startedAt = performance.now();
				this.scheduler.start(animationName, (time) => {
					const multiplier = pressedContentTintMultiplier(time - startedAt, targetMultiplier);
					if (multiplier === 1) return true;
					applyMultiplier(multiplier);
					return false;
				});
			} else if (pressed || !this.scheduler || startMultiplier === targetMultiplier) {
				applyMultiplier(targetMultiplier);
			} else {
				const startedAt = performance.now();
				this.scheduler.start(animationName, (time) => {
					const progress = Math.min(
						1,
						(time - startedAt) / ORIGINAL_INTERACTION.pressedReleaseDurationMs,
					);
					const eased = cubicOut(progress);
					applyMultiplier(startMultiplier + (targetMultiplier - startMultiplier) * eased);
					this.scheduler?.invalidate();
					return progress < 1;
				});
			}
		} else if (target.kind !== "page") {
			shade.visible = false;
			shade.alpha = ORIGINAL_INTERACTION.pressedShadeAlpha;
		} else if (pressed) {
			shade.alpha = ORIGINAL_INTERACTION.pressedShadeAlpha;
			shade.visible = true;
		} else if (shade.visible) {
			const startAlpha = shade.alpha;
			const startedAt = performance.now();
			const scheduler = this.scheduler;
			if (!scheduler) {
				shade.visible = false;
				shade.alpha = ORIGINAL_INTERACTION.pressedShadeAlpha;
			} else {
				scheduler.start(animationName, (time) => {
					const progress = Math.min(
						1,
						(time - startedAt) / ORIGINAL_INTERACTION.pressedReleaseDurationMs,
					);
					shade.alpha = startAlpha * (1 - cubicOut(progress));
					if (progress >= 1) {
						shade.visible = false;
						shade.alpha = ORIGINAL_INTERACTION.pressedShadeAlpha;
					}
					scheduler.invalidate();
					return progress < 1;
				});
			}
		}
		syncCellSpatial(view);
		this.syncState();
	}

	private clearLongPress() {
		if (this.longPressTimer !== undefined) clearTimeout(this.longPressTimer);
		this.longPressTimer = undefined;
	}

	private scheduleLongPress() {
		this.clearLongPress();
		if (!this.pressedTarget) return;
		this.longPressTimer = setTimeout(() => {
			if (
				this.pointerMode === "candidate" &&
				this.pressedTarget !== undefined &&
				distanceBetween(this.pointerStart, this.pointerCurrent) <= GESTURE_SLOP
			) {
				this.beginDrag(this.pressedTarget);
			}
		}, LONG_PRESS_MS);
	}

	private beginDrag(target: HitTarget) {
		if (target.kind === "folder-child") {
			this.beginFolderDrag(target);
			return;
		}
		this.beginDesktopDrag(target);
	}

	private beginDesktopDrag(target: PageHitTarget | DockHitTarget) {
		this.trashPlacement =
			target.kind === "dock"
				? (trashPlacementForDockDrag(target.slotIndex, this.dockItems.length) ?? "left")
				: "left";
		this.trashRoot.x = trashCenterX(
			this.dockItems.length,
			this.trashPlacement,
			this.layout.viewport.width,
		);
		const designCenter = this.designPosition(target.view);
		this.currentDragGrabOffset = dragGrabOffset(designCenter, this.pointerCurrent);
		this.draggedView = target.view;
		this.clearSlotMotion(target.view, true);
		this.setDesktopDragActive(true);
		this.pointerMode = "dragging";
		this.setPressed(target, false);
		this.actor.send({ type: "POINTER_ABORT" });
		const location: SlotLocation =
			target.kind === "page"
				? { kind: "page", pageIndex: target.pageIndex, slotIndex: target.slotIndex }
				: { kind: "dock", slotIndex: target.slotIndex };
		attachCellView(target.view, this.dragRoot);
		target.view.presentationOffset = { x: 0, y: 0, z: 0 };
		setCellScreenPosition(
			target.view,
			designCenter,
			target.kind === "page" ? this.pageSinkDepthZ : target.view.spatial.position.z,
		);
		this.animateCellDepth(target.view, ORIGINAL_INTERACTION.dragLiftZ, CELL_LIFT_DURATION_MS);
		this.animateCellPresentationScale(
			target.view,
			ORIGINAL_INTERACTION.dragPresentationScale,
			CELL_LIFT_DURATION_MS,
		);
		// Starting a page drag is a render-layer ownership handoff, not a transition:
		// the complete Cell moves to dragRoot while its logical slot becomes a vacancy.
		this.setDragSession(startDragSession(location), false);
		this.animateCellLiftSurfaces(target.view, 1, CELL_LIFT_DURATION_MS);
		this.moveDraggedView(this.pointerCurrent);
		this.app.canvas.dataset.gesture = "dragging";
		this.scheduler?.invalidate();
	}

	private beginFolderDrag(target: FolderChildHitTarget) {
		const session = this.folderSession;
		if (!session || session.phase !== "open") return;
		this.stopFolderPageSettle();
		this.scheduler?.stop("folder-drag-page");
		this.ensureFolderDragTrailingPage({
			kind: "page",
			pageIndex: target.pageIndex,
			slotIndex: target.slotIndex,
		});
		const designCenter = {
			x:
				target.view.spatial.position.x +
				target.pageIndex * this.layout.folder.pageStride +
				session.pager.pageOffset,
			y: target.view.spatial.position.y,
		};
		this.currentDragGrabOffset = dragGrabOffset(designCenter, this.pointerCurrent);
		this.draggedView = target.view;
		this.clearSlotMotion(target.view, true);
		this.pointerMode = "dragging";
		this.setPressed(target, false);
		attachCellView(target.view, this.folderRoot);
		target.view.presentationOffset = { x: 0, y: 0, z: 0 };
		setCellScreenPosition(target.view, designCenter, 0);
		this.animateCellDepth(target.view, ORIGINAL_INTERACTION.dragLiftZ, CELL_LIFT_DURATION_MS);
		this.animateCellPresentationScale(
			target.view,
			ORIGINAL_INTERACTION.dragPresentationScale,
			CELL_LIFT_DURATION_MS,
		);
		this.animateCellLiftSurfaces(target.view, 1, CELL_LIFT_DURATION_MS);
		this.folderDragSession = startReorderSession({
			kind: "page",
			pageIndex: target.pageIndex,
			slotIndex: target.slotIndex,
		});
		this.moveFolderDraggedView(this.pointerCurrent);
		this.app.canvas.dataset.gesture = "folder-dragging";
		this.app.canvas.dataset.folderReordering = "true";
		this.scheduler?.invalidate();
	}

	private createFolderPageView(pageIndex: number) {
		const itemsRoot = this.folderItemsRoot;
		if (!itemsRoot) return undefined;
		const page = new Container();
		page.x = pageIndex * this.layout.folder.pageStride;
		this.folderPageViews[pageIndex] = page;
		itemsRoot.addChild(page);
		return page;
	}

	private setFolderPageCount(pageCount: number) {
		const session = this.folderSession;
		const dotsParent = this.folderBookcase?.parent;
		if (!session || !dotsParent) return;
		const nextPageCount = Math.max(1, pageCount);
		const needsDots = nextPageCount > 1;
		if (
			session.pager.pageCount === nextPageCount &&
			(this.folderDots?.pageCount ?? 1) === nextPageCount
		) {
			if (this.folderDots) {
				syncPageDots(this.folderDots, session.pager.pageOffset, session.pager.pageStride);
			}
			this.syncFolderPagerDataset();
			return;
		}
		session.pager = { ...session.pager, pageCount: nextPageCount };
		if (this.folderDots) {
			this.folderDots.root.removeFromParent();
			this.folderDots.root.destroy({ children: true });
			this.folderDots = undefined;
		}
		if (needsDots) {
			this.folderDots = createPageDots(
				nextPageCount,
				this.layout.folder.dotY,
				this.theme.assets.pageDots,
				this.layout,
			);
			setPageDotsAlpha(this.folderDots, this.folderDotsAlpha);
			if (session.phase !== "open") this.folderDots.root.visible = false;
			dotsParent.addChild(this.folderDots.root);
			syncPageDots(this.folderDots, session.pager.pageOffset, session.pager.pageStride);
		}
		this.syncFolderPagerDataset();
	}

	private ensureFolderDragTrailingPage(draggedLocation: PageLocation) {
		const session = this.folderSession;
		if (!session) return;
		const nextPages = ensureFolderTrailingPage(
			session.itemPages,
			this.folderPageCapacity,
			draggedLocation,
		);
		if (nextPages.length === session.itemPages.length) return;
		session.itemPages = nextPages;
		this.markSemanticStructureChanged();
		this.folderChildPages.push(createPageSlots([], this.folderPageCapacity));
		this.createFolderPageView(nextPages.length - 1);
		this.setFolderPageCount(nextPages.length);
	}

	private trimFolderDragTrailingPages() {
		const session = this.folderSession;
		if (!session) return;
		const nextPages = trimFolderTrailingPages(session.itemPages);
		while (this.folderPageViews.length > nextPages.length) {
			const page = this.folderPageViews.pop();
			page?.removeFromParent();
			page?.destroy({ children: true });
			this.folderChildPages.pop();
		}
		if (nextPages.length !== session.itemPages.length) this.markSemanticStructureChanged();
		session.itemPages = nextPages;
		const pageIndex = Math.min(session.pager.pageIndex, nextPages.length - 1);
		session.pager = finishFolderPage({ ...session.pager, pageCount: nextPages.length }, pageIndex);
		this.setFolderPageCount(nextPages.length);
	}

	private moveDraggedView(point: Point) {
		if (this.folderDragSession) {
			this.moveFolderDraggedView(point);
			return;
		}
		if (!this.draggedView || !this.dragSession) return;
		const dragCenter = applyDragGrabOffset(point, this.currentDragGrabOffset);
		setCellScreenPosition(this.draggedView, dragCenter, this.draggedView.spatial.position.z);
		const overTrash = this.desktopDragActive && this.isTrashPoint(point);
		this.updateTrashTarget(overTrash);
		if (overTrash) {
			this.setDragSession(setDragSurface(this.dragSession, "bottom"));
			this.cancelEdgePage();
			this.syncState();
			return;
		}

		const snapshot = this.actor.getSnapshot();
		// Edge paging is navigation, not a change of drop surface. The bottom
		// band keeps its brickless presentation even at the left/right edge.
		const overDockSurface = isPointInDockRegion(this.layout, dragCenter);
		const direction = edgePageDirection(
			point,
			snapshot.context.pageIndex,
			this.pageItems.length,
			this.layout.viewport.width,
		);
		this.scheduleDesktopEdgePage(direction);
		if (direction !== undefined || this.programmaticPageTarget !== undefined) {
			this.setDragSession(setDragSurface(this.dragSession, overDockSurface ? "bottom" : "page"));
			this.syncState();
			return;
		}

		const cellIndex = pointToCellIndex(this.layout, dragCenter);
		const dockIndex = this.dockDropIndex(dragCenter);
		if (cellIndex === undefined && dockIndex === undefined && overDockSurface) {
			this.setDragSession(setDragSurface(this.dragSession, "bottom"));
			this.syncState();
			return;
		}
		const targetLocation: SlotLocation | undefined =
			cellIndex !== undefined
				? this.pageDropLocation(snapshot.context.pageIndex, cellIndex)
				: dockIndex !== undefined
					? { kind: "dock", slotIndex: dockIndex }
					: undefined;
		const plan = planDragTarget(
			this.dragSession,
			targetLocation,
			this.dockItems.length,
			this.layout.mode.dockCapacity,
		);
		this.setDragSession(plan.session);
		if (plan.moveTo) this.moveToSlot(plan.moveTo);
		this.syncState();
	}

	private moveFolderDraggedView(point: Point) {
		const session = this.folderSession;
		const dragSession = this.folderDragSession;
		const draggedView = this.draggedView;
		if (!session || !dragSession || !draggedView || session.phase !== "open") return;
		const dragCenter = applyDragGrabOffset(point, this.currentDragGrabOffset);
		setCellScreenPosition(draggedView, dragCenter, draggedView.spatial.position.z);

		if (this.folderDragPageTarget !== undefined) {
			this.syncState();
			return;
		}
		const direction = folderEdgePageDirection(
			point,
			session.pager.pageIndex,
			session.pager.pageCount,
			this.layout.viewport.width,
		);
		if (direction !== undefined) {
			this.scheduleFolderEdgePage(direction, session);
			this.syncState();
			return;
		}
		this.cancelEdgePage();

		const requestedSlot = pointToFolderCellIndex(dragCenter, this.layout.folder);
		if (requestedSlot === undefined) {
			this.syncState();
			return;
		}
		const target = pageDropLocation(
			session.itemPages,
			session.pager.pageIndex,
			requestedSlot,
			dragSession.location,
			this.folderPageCapacity,
		);
		if (!sameSlot(dragSession.location, target)) this.moveFolderToSlot(target);
		this.syncState();
	}

	private moveFolderToSlot(target: PageLocation) {
		const session = this.folderSession;
		const dragSession = this.folderDragSession;
		if (!session || !dragSession) return;
		const positions = this.captureFolderDesignPositions();
		const views = indexCellViews(this.folderChildPages);
		const movedItems = movePageSlot(
			session.itemPages,
			dragSession.location,
			target,
			this.folderPageCapacity,
		);
		session.itemPages = movedItems.pages;
		this.folderChildPages = projectCellViewPages(movedItems.pages, views);
		this.markSemanticStructureChanged();
		this.folderDragSession = updateReorderLocation(dragSession, movedItems.location);
		this.layoutFolderSlots(
			positions,
			this.slotMotionStrategy.plan(projectCellViewTransitions(movedItems.transitionBatch, views), {
				columns: this.layout.folder.gridColumns,
				excluded: this.draggedView ? new Set([this.draggedView]) : undefined,
			}),
		);
	}

	private captureFolderDesignPositions() {
		const positions = new Map<CellView, Point>();
		const pagerOffset = this.folderSession?.pager.pageOffset ?? 0;
		for (const view of this.folderCells()) {
			const pageIndex = this.folderPageViews.indexOf(view.container.parent as Container);
			const parentOffset =
				pageIndex < 0 ? 0 : pageIndex * this.layout.folder.pageStride + pagerOffset;
			positions.set(view, {
				x: view.spatial.position.x + parentOffset,
				y: view.spatial.position.y,
			});
		}
		return positions;
	}

	private layoutFolderSlots(
		designPositions: ReadonlyMap<CellView, Point>,
		motionPlan: SlotMotionPlan<CellView>,
	) {
		const pagerOffset = this.folderSession?.pager.pageOffset ?? 0;
		const startedAt = performance.now();
		const targets = new Map<CellView, Point>();
		this.folderChildPages.forEach((views, pageIndex) => {
			const page = this.folderPageViews[pageIndex];
			if (!page) return;
			views.forEach((view, slotIndex) => {
				if (!view) return;
				styleFolderChildView(view);
				if (view === this.draggedView) return;
				const previousPosition = designPositions?.get(view);
				attachCellView(view, page);
				if (previousPosition) {
					setCellPosition(
						view,
						{
							x: previousPosition.x - pageIndex * this.layout.folder.pageStride - pagerOffset,
							y: previousPosition.y,
						},
						0,
					);
				}
				const center = folderCellCenter(slotIndex, this.layout.folder);
				targets.set(view, center);
				if (!motionPlan.motions.has(view) && !this.slotMotions.has(view)) {
					setCellPosition(view, center, 0);
				}
			});
		});
		applySlotMotionPlan(motionPlan, (view, motion) => {
			const target = targets.get(view);
			if (!target) return;
			this.movePlannedViewTo(view, target, motion, startedAt);
		});
	}

	private slotCenter(location: SlotLocation) {
		if (location.kind === "dock") {
			return dockCellCenter(this.layout, location.slotIndex, this.dockCellViews.length);
		}
		return pageCellCenterInViewport(
			this.layout,
			location.pageIndex,
			location.slotIndex,
			this.actor.getSnapshot().context.pageOffset,
		);
	}

	private pageDropLocation(pageIndex: number, requestedSlotIndex: number): SlotLocation {
		return pageDropLocation(
			this.pageItems,
			pageIndex,
			requestedSlotIndex,
			this.dragLocation?.kind === "page" ? this.dragLocation : undefined,
			this.layout.mode.capacity,
		);
	}

	private dockDropIndex(point: Point) {
		const sourceDockIndex =
			this.dragSession?.location.kind === "dock" ? this.dragSession.location.slotIndex : undefined;
		const targetCount = dockTargetCount(
			this.dockItems.length,
			this.layout.mode.dockCapacity,
			sourceDockIndex,
		);
		return resolveDockDropIndex({
			layout: this.layout,
			dragCenter: point,
			pointer: this.pointerCurrent,
			pointerStart: this.pointerStart,
			targetCount,
			trashPlacement: this.trashPlacement,
			sourceDockIndex,
		});
	}

	private findViewLocation(view: CellView): SlotLocation | undefined {
		for (let pageIndex = 0; pageIndex < this.cellViews.length; pageIndex++) {
			const slotIndex = this.cellViews[pageIndex]?.indexOf(view) ?? -1;
			if (slotIndex >= 0) return { kind: "page", pageIndex, slotIndex };
		}
		const dockIndex = this.dockCellViews.indexOf(view);
		return dockIndex >= 0 ? { kind: "dock", slotIndex: dockIndex } : undefined;
	}

	private attachViewAtLocation(view: CellView, location: SlotLocation) {
		this.clearSlotMotion(view);
		this.styleViewForLocation(view, location);
		if (location.kind === "dock") {
			attachCellView(view, this.dockRoot);
			setCellPosition(
				view,
				dockCellCenter(this.layout, location.slotIndex, this.dockCellViews.length),
				0,
			);
			return;
		}
		const brickLayer = this.pageBrickLayers[location.pageIndex];
		const contentLayer = this.pageContentLayers[location.pageIndex];
		if (!brickLayer || !contentLayer) return;
		attachCellView(view, contentLayer, brickLayer);
		setCellPosition(view, cellCenter(this.layout, location.slotIndex), 0);
	}

	private completeDragLanding(view: CellView, location: SlotLocation) {
		if (this.draggedView !== view) return;
		// A zero-distance landing can complete before the fade. Freeze the last
		// local result before reattaching the Cell to baseSceneRoot so it cannot
		// sample itself while the overlay finishes fading out.
		this.liveDragBackdropController?.freezeCapture();
		// The moving Cell and its destination vacancy exchange ownership in one frame.
		this.setDragSession(undefined, false);
		this.draggedView = undefined;
		this.attachViewAtLocation(view, location);
		this.syncState();
	}

	private deleteDraggedItem() {
		if (!this.draggedView || !this.dragLocation) return;
		const view = this.draggedView;
		const positions = this.captureDesignPositions();
		const views = indexCellViews(this.cellViews, this.dockCellViews);
		const items = removeSlot({ pages: this.pageItems, dock: this.dockItems }, this.dragLocation);
		const dockCountChanged = items.dock.length !== this.dockItems.length;
		this.pageItems = items.pages;
		this.dockItems = items.dock;
		this.cellViews = projectCellViewPages(items.pages, views);
		this.dockCellViews = projectCellViewDock(items.dock, views);
		this.markSemanticStructureChanged();
		this.clearSlotMotion(view);
		this.setDragSession(undefined);
		this.liveDragBackdropController?.clear();
		this.stopCellAnimations(view);
		destroyCellView(view);
		this.draggedView = undefined;
		this.pressedTarget = undefined;
		this.updateTrashTarget(false);
		const motionPlan = this.slotMotionStrategy.plan(
			projectCellViewTransitions(items.transitionBatch, views),
			{
				columns: this.layout.mode.columns,
			},
		);
		this.layoutSlots(positions, this.withDockAreaRelayout(motionPlan, dockCountChanged));
		this.app.canvas.dataset.lastDeletedItem = view.item.id;
		this.app.canvas.dataset.gesture = "idle";
		this.syncState();
	}

	private moveToSlot(target: SlotLocation) {
		if (!this.dragSession) return;
		const source = this.dragSession.location;
		const designPositions = this.captureDesignPositions();
		const views = indexCellViews(this.cellViews, this.dockCellViews);
		const movedItems = moveSlot(
			{ pages: this.pageItems, dock: this.dockItems },
			source,
			target,
			this.layout.mode.capacity,
			this.layout.mode.dockCapacity,
		);
		const dockCountChanged = movedItems.dock.length !== this.dockItems.length;
		this.pageItems = movedItems.pages;
		this.dockItems = movedItems.dock;
		this.cellViews = projectCellViewPages(movedItems.pages, views);
		this.dockCellViews = projectCellViewDock(movedItems.dock, views);
		this.markSemanticStructureChanged();
		this.dragSession = updateDragLocation(this.dragSession, movedItems.location);
		const motionPlan = this.slotMotionStrategy.plan(
			projectCellViewTransitions(movedItems.transitionBatch, views),
			{
				columns: this.layout.mode.columns,
				excluded: this.draggedView ? new Set([this.draggedView]) : undefined,
			},
		);
		this.layoutSlots(designPositions, this.withDockAreaRelayout(motionPlan, dockCountChanged));
		this.ensureDesktopDragTrailingPage();
	}

	private withDockAreaRelayout(
		basePlan: SlotMotionPlan<CellView>,
		dockCountChanged: boolean,
	): SlotMotionPlan<CellView> {
		if (!dockCountChanged) return basePlan;
		const motions = new Map(basePlan.motions);
		for (const view of this.dockCellViews) {
			if (view === this.draggedView || this.landingViews.has(view)) continue;
			motions.set(view, { path: "direct", phase: "dock-area-relayout" });
		}
		return { motions };
	}

	private captureDesignPositions() {
		const positions = new Map<CellView, Point>();
		for (const view of [...this.pageCellViews(), ...this.dockCellViews]) {
			positions.set(view, this.designPosition(view));
		}
		return positions;
	}

	private designPosition(view: CellView): Point {
		const pageIndex = this.pageContentLayers.indexOf(view.container.parent as Container);
		if (pageIndex === -1) {
			const projected = cellScreenPosition(view);
			return { x: projected.x, y: projected.y };
		}
		const pageOffset = this.actor.getSnapshot().context.pageOffset;
		const pageZ = this.pageSpatialNodes.get(this.pageViews[pageIndex]!)?.position.z ?? 0;
		const localPosition = cellWorldPosition(view);
		const projected = projectPoint(
			{
				x: localPosition.x + pageIndex * this.layout.viewport.width + pageOffset,
				y: localPosition.y,
				z: pageZ + localPosition.z,
			},
			this.layout.camera,
		);
		return { x: projected.x, y: projected.y };
	}

	private beginElevatedLanding(view: CellView) {
		const position = this.designPosition(view);
		this.scheduler?.stop(`cell-lift-y-${view.item.id}`);
		this.dockReplacementPresentation.delete(view);
		commitCellPresentationOffset(view);
		this.landingViews.add(view);
		// Keep the actively dragged Cell above the passively displaced Cell while both
		// share the drag layer during a full-Dock swap.
		attachCellViewAt(view, this.dragRoot, 0);
		setCellScreenPosition(view, position, view.spatial.position.z);
	}

	private settleElevatedLanding(view: CellView, location: SlotLocation) {
		this.moveViewTo(view, this.slotCenter(location), {
			phase: "landing",
			onComplete: () => {
				if (!this.landingViews.delete(view)) return;
				const finalLocation = this.findViewLocation(view) ?? location;
				this.attachViewAtLocation(view, finalLocation);
				this.syncState();
			},
		});
	}

	private layoutSlots(
		designPositions: ReadonlyMap<CellView, Point>,
		motionPlan: SlotMotionPlan<CellView>,
	) {
		const startedAt = performance.now();
		const targets = new Map<CellView, Point>();
		this.cellViews.forEach((views, pageIndex) => {
			const brickLayer = this.pageBrickLayers[pageIndex];
			const contentLayer = this.pageContentLayers[pageIndex];
			if (!brickLayer || !contentLayer) return;
			views.forEach((view, slotIndex) => {
				if (!view) return;
				this.styleViewForLocation(view, { kind: "page", pageIndex, slotIndex });
				if (view === this.draggedView || this.landingViews.has(view)) return;
				const previousPosition = designPositions?.get(view);
				attachCellView(view, contentLayer, brickLayer);
				const center = cellCenter(this.layout, slotIndex);
				if (previousPosition) {
					const logical = unprojectPoint(previousPosition, this.pageSinkDepthZ, this.layout.camera);
					setCellPosition(
						view,
						{
							x:
								logical.x -
								pageIndex * this.layout.viewport.width -
								this.actor.getSnapshot().context.pageOffset,
							y: logical.y,
						},
						0,
					);
				}
				targets.set(view, center);
				if (!motionPlan.motions.has(view) && !this.slotMotions.has(view)) {
					setCellPosition(view, center, 0);
				}
			});
		});
		this.dockCellViews.forEach((view, slotIndex) => {
			this.styleViewForLocation(view, { kind: "dock", slotIndex });
			if (view === this.draggedView || this.landingViews.has(view)) return;
			const previousPosition = designPositions?.get(view);
			if (!this.dockReplacementPresentation.has(view)) {
				attachCellView(view, this.dockRoot);
			}
			const center = dockCellCenter(
				this.layout,
				slotIndex,
				this.dockCellViews.length,
				this.desktopDragActive ? this.trashPlacement : undefined,
			);
			if (previousPosition) {
				setCellScreenPosition(view, previousPosition, view.spatial.position.z);
			}
			targets.set(view, center);
			if (!motionPlan.motions.has(view) && !this.slotMotions.has(view)) {
				setCellPosition(view, center, 0);
			}
		});
		applySlotMotionPlan(motionPlan, (view, motion) => {
			const target = targets.get(view);
			if (!target) return;
			this.movePlannedViewTo(view, target, motion, startedAt);
		});
	}

	private movePlannedViewTo(
		view: CellView,
		target: Point,
		motion: Readonly<PlannedSlotMotion>,
		startedAt: number,
	) {
		this.moveViewTo(view, target, {
			delayMs: motion.delayMs,
			path: motion.path,
			phase: motion.phase,
			startedAt,
		});
	}

	private resetSlotMotionPresentation(view: CellView) {
		view.slotMotionScale = 1;
		view.slotMotionColorMultiplier = 1;
		syncCellSpatial(view);
	}

	private clearSlotMotion(view: CellView, foldScaleIntoPresentation = false) {
		const motion = this.slotMotions.get(view);
		if (foldScaleIntoPresentation) {
			view.presentationScale *= view.slotMotionScale;
		}
		this.slotMotions.delete(view);
		this.resetSlotMotionPresentation(view);
		if (motion?.pageBatchDetached) this.syncPageSurfaceOwnership();
	}

	private moveViewTo(view: CellView, target: Point, options: SlotMotionOptions) {
		const targetZ = options.phase === "landing" ? 0 : view.spatial.position.z;
		const targetPosition =
			targetZ === 0
				? { x: target.x, y: target.y, z: 0 }
				: unprojectPoint(target, targetZ, this.layout.camera);
		const distance = Math.hypot(
			targetPosition.x - view.spatial.position.x,
			targetPosition.y - view.spatial.position.y,
			targetPosition.z - view.spatial.position.z,
		);
		this.scheduler?.stop(`cell-lift-${view.item.id}`);
		if (distance < 0.1) {
			this.clearSlotMotion(view);
			view.spatial.position = targetPosition;
			syncCellSpatial(view);
			options.onComplete?.();
			return;
		}
		const previousMotion = this.slotMotions.get(view);
		const run = this.slotMotionStrategy.create({
			presentationMode: this.theme.interaction.slotMotionPresentation,
			from: { ...view.spatial.position },
			fromPresentation: {
				colorMultiplier: view.slotMotionColorMultiplier,
				scale: view.slotMotionScale,
			},
			to: targetPosition,
			startedAt: options.startedAt ?? performance.now(),
			delayMs: options.delayMs,
			phase: options.phase,
			path: options.path ?? "direct",
		});
		this.slotMotions.set(view, {
			run,
			pageBatchDetached: false,
			onComplete: options.onComplete,
		});
		if (previousMotion?.pageBatchDetached) this.syncPageSurfaceOwnership();
		this.app.canvas.dataset.layoutMotion = this.slotMotionStrategy.id;
		this.scheduler?.start("slot-motions", this.stepSlotMotions);
	}

	private readonly stepSlotMotions = (time: number) => {
		const completions: (() => void)[] = [];
		let pageSurfaceOwnershipChanged = false;
		for (const [view, motion] of this.slotMotions) {
			const sample = motion.run.sample(time);
			const presentation = motion.run.samplePresentation(time);
			if (motion.pageBatchDetached !== sample.detachedFromPageBatch) {
				motion.pageBatchDetached = sample.detachedFromPageBatch;
				pageSurfaceOwnershipChanged = true;
			}
			view.spatial.position = { ...sample.position };
			view.slotMotionScale = presentation.scale;
			view.slotMotionColorMultiplier = presentation.colorMultiplier;
			syncCellSpatial(view);
			setCellRenderOrder(view, spatialOrder(sample.position.z));
			if (sample.done) {
				this.slotMotions.delete(view);
				this.resetSlotMotionPresentation(view);
				if (motion.onComplete) completions.push(motion.onComplete);
			}
		}
		if (pageSurfaceOwnershipChanged) this.syncPageSurfaceOwnership();
		for (const complete of completions) complete();

		if (this.slotMotions.size > 0) return true;
		this.app.canvas.dataset.layoutMotion = "idle";
		return false;
	};

	private cancelEdgePage() {
		this.edgePageScheduler.cancel();
	}

	private scheduleDesktopEdgePage(direction: -1 | 1 | undefined) {
		if (this.programmaticPageTarget !== undefined) return;
		this.edgePageScheduler.arm(direction, DESKTOP_EDGE_PAGE_DELAY_MS, (armedDirection) => {
			const currentPage = this.actor.getSnapshot().context.pageIndex;
			this.startProgrammaticDesktopPage(currentPage + armedDirection, "drag");
		});
	}

	private scheduleFolderEdgePage(direction: -1 | 1, session: FolderSession) {
		if (this.folderDragPageTarget !== undefined) return;
		this.edgePageScheduler.arm(direction, FOLDER_EDGE_PAGE_DELAY_MS, (armedDirection) => {
			if (this.folderSession !== session || !this.folderDragSession) return;
			this.startFolderDragPage(session.pager.pageIndex + armedDirection);
		});
	}

	private startProgrammaticDesktopPage(pageIndex: number, source: "drag" | "semantic") {
		const snapshot = this.actor.getSnapshot();
		if (
			pageIndex < 0 ||
			pageIndex >= snapshot.context.pageCount ||
			pageIndex === snapshot.context.pageIndex ||
			this.programmaticPageTarget !== undefined
		) {
			return;
		}
		const startOffset = snapshot.context.pageOffset;
		const targetOffset = -pageIndex * this.layout.viewport.width;
		const startedAt = performance.now();
		const durationMs =
			source === "drag" ? DRAG_PAGE_DURATION_MS : this.pageMotionStrategy.settleDurationMs;
		this.programmaticPageTarget = pageIndex;
		this.programmaticPageSource = source;
		this.programmaticPageTimeline = {
			phase: "programmatic",
			progress: 0,
			fromOffset: startOffset,
			toOffset: targetOffset,
		};
		if (source === "semantic") {
			// Web accessibility adaptation: the original has no hardware-key page
			// command. Use the focused Cell center as the recovered effect's touch
			// origin and the selected strategy's original release duration; no new
			// visual timing or gesture coordinate is introduced.
			this.beginPageMotionEffectRun(startedAt);
			this.startDesktopDotSlide(targetOffset, startedAt);
		}
		this.animatePagingDepth(true);
		this.app.canvas.dataset.programmaticPage = `${source}:${pageIndex}`;
		this.syncState();

		this.scheduler?.start("programmatic-desktop-page", (time) => {
			const progress = Math.min(1, (time - startedAt) / durationMs);
			const eased = cubicOut(progress);
			this.programmaticPageTimeline = {
				phase: "programmatic",
				progress,
				fromOffset: startOffset,
				toOffset: targetOffset,
			};
			this.actor.send({
				type: "DRAG_PAGE_FRAME",
				offset: startOffset + (targetOffset - startOffset) * eased,
			});
			if (progress >= 1) {
				this.completeProgrammaticDesktopPage(pageIndex);
				return false;
			}
			return true;
		});
	}

	private completeProgrammaticDesktopPage(pageIndex: number) {
		const source = this.programmaticPageSource;
		this.actor.send({ type: "DRAG_PAGE_DONE", pageIndex });
		this.programmaticPageTarget = undefined;
		this.programmaticPageSource = undefined;
		this.programmaticPageTimeline = undefined;
		delete this.app.canvas.dataset.programmaticPage;
		const targetIndex = pointToCellIndex(this.layout, this.pointerCurrent);
		if (targetIndex !== undefined && this.dragSession) {
			const target = this.pageDropLocation(pageIndex, targetIndex);
			const plan = planDragTarget(
				this.dragSession,
				target,
				this.dockItems.length,
				this.layout.mode.dockCapacity,
			);
			this.setDragSession(plan.session);
			if (plan.moveTo) this.moveToSlot(plan.moveTo);
		}
		// Semantic paging follows the same split transaction as a pointer settle:
		// the page rises when its own strategy completes, while the independent
		// original 400ms DotView slide owns dot depth and visibility retirement.
		if (source === "semantic") this.animatePagePagingDepth(false);
		else this.animatePagingDepth(false);
		this.syncState();
	}

	private startFolderDragPage(pageIndex: number) {
		const session = this.folderSession;
		if (
			!session ||
			this.folderDragPageTarget !== undefined ||
			pageIndex < 0 ||
			pageIndex >= session.pager.pageCount ||
			pageIndex === session.pager.pageIndex
		) {
			return;
		}
		const startOffset = session.pager.pageOffset;
		const targetOffset = -pageIndex * session.pager.pageStride;
		const startedAt = performance.now();
		this.folderDragPageTarget = pageIndex;
		this.animatePageDotsVisibility("folder", "appearing");
		this.app.canvas.dataset.folderEdgePage = String(pageIndex);
		this.scheduler?.start("folder-drag-page", (time) => {
			if (this.folderSession !== session || !this.folderDragSession) return false;
			const progress = Math.min(1, (time - startedAt) / DRAG_PAGE_DURATION_MS);
			const pageOffset = startOffset + (targetOffset - startOffset) * cubicOut(progress);
			session.pager = {
				...session.pager,
				pageOffset,
				rawPageOffset: pageOffset,
			};
			this.syncFolderPagerDataset();
			this.syncState();
			if (progress < 1) return true;
			this.completeFolderDragPage(pageIndex, true);
			return false;
		});
	}

	private completeFolderDragPage(pageIndex: number, reevaluate: boolean) {
		const session = this.folderSession;
		if (!session) return;
		session.pager = finishFolderPage(session.pager, pageIndex);
		this.folderDragPageTarget = undefined;
		this.animatePageDotsVisibility("folder", "retiring");
		delete this.app.canvas.dataset.folderEdgePage;
		this.syncFolderPagerDataset();
		if (reevaluate) this.moveFolderDraggedView(this.pointerCurrent);
	}

	private findFolderViewLocation(view: CellView): PageLocation | undefined {
		for (let pageIndex = 0; pageIndex < this.folderChildPages.length; pageIndex++) {
			const slotIndex = this.folderChildPages[pageIndex]?.indexOf(view) ?? -1;
			if (slotIndex >= 0) return { kind: "page", pageIndex, slotIndex };
		}
		return undefined;
	}

	private completeFolderDragLanding(view: CellView, location: PageLocation) {
		if (this.draggedView !== view) return;
		const page = this.folderPageViews[location.pageIndex];
		if (!page) return;
		this.clearSlotMotion(view);
		styleFolderChildView(view);
		attachCellView(view, page);
		setCellPosition(view, folderCellCenter(location.slotIndex, this.layout.folder), 0);
		this.folderDragSession = undefined;
		this.draggedView = undefined;
		delete this.app.canvas.dataset.folderReordering;
		this.syncState();
	}

	private finishFolderDrag() {
		const session = this.folderSession;
		const dragSession = this.folderDragSession;
		const draggedView = this.draggedView;
		if (!session || !dragSession || !draggedView) return;
		this.cancelEdgePage();
		if (this.folderDragPageTarget !== undefined) {
			const pageIndex = this.folderDragPageTarget;
			this.scheduler?.stop("folder-drag-page");
			this.completeFolderDragPage(pageIndex, false);
		}

		this.trimFolderDragTrailingPages();
		this.folderLayouts = commitFolderLayout(
			this.folderLayouts,
			session.folder.id,
			session.itemPages,
		);
		if (session.sourceView.folderPreview) {
			updateFolderPreviewGraphic(
				session.sourceView.folderPreview,
				folderPageItems(session.itemPages, 0),
				session.folder.children.length,
				this.layout,
				this.iconTextures,
			);
		}
		this.app.canvas.dataset.folderContents = session.itemPages
			.map((page) => page.map((item) => item?.id ?? "_").join(","))
			.join("|");
		this.app.canvas.dataset.gesture = "idle";
		this.animateCellPresentationScale(draggedView, 1, CELL_FALL_DURATION_MS);
		this.animateCellLiftSurfaces(draggedView, 0, CELL_FALL_DURATION_MS);
		const landingLocation = this.findFolderViewLocation(draggedView) ?? dragSession.location;
		const target = folderCellCenter(landingLocation.slotIndex, this.layout.folder);
		this.moveViewTo(
			draggedView,
			{
				x:
					target.x +
					landingLocation.pageIndex * session.pager.pageStride +
					session.pager.pageOffset,
				y: target.y,
			},
			{
				phase: "landing",
				onComplete: () => this.completeFolderDragLanding(draggedView, landingLocation),
			},
		);
		this.syncState();
	}

	private finishDrag() {
		const draggedView = this.draggedView;
		if (!draggedView || !this.dragSession) return;
		this.cancelEdgePage();
		if (this.programmaticPageTarget !== undefined) {
			const pageIndex = this.programmaticPageTarget;
			this.scheduler?.stop("programmatic-desktop-page");
			this.completeProgrammaticDesktopPage(pageIndex);
		}
		if (this.trashActive) {
			this.deleteDraggedItem();
			this.setDesktopDragActive(false);
			this.commitPageBrickTextures();
			return;
		}
		const dockSwap = pendingDockSwap(this.dragSession);
		if (dockSwap) {
			const displacedView = this.dockCellViews[dockSwap.target.slotIndex];
			if (displacedView) this.beginElevatedLanding(displacedView);
			this.setDragSession(setDragSurface(this.dragSession, "bottom"));
			this.moveToSlot(dockSwap.target);
			if (displacedView) this.settleElevatedLanding(displacedView, dockSwap.displacedLanding);
		}
		this.app.canvas.dataset.gesture = "idle";
		this.animateCellPresentationScale(draggedView, 1, CELL_FALL_DURATION_MS);
		this.animateCellLiftSurfaces(draggedView, 0, CELL_FALL_DURATION_MS);
		this.setDesktopDragActive(false);
		const landingLocation = this.findViewLocation(draggedView);
		if (landingLocation) {
			// Landing remains part of the drag visual transaction: the complete moving Cell
			// keeps its brick and the destination vacancy stays hidden until arrival.
			this.setDragSession(prepareDragLanding(this.dragSession), false);
			// Original CellAnimation commits every final slot texture on pointer-up while
			// movement is still settling, then fades the previous texture for 300 ms.
			this.commitPageBrickTextures();
			this.moveViewTo(draggedView, this.slotCenter(landingLocation), {
				phase: "landing",
				onComplete: () => {
					const finalLocation = this.findViewLocation(draggedView) ?? landingLocation;
					this.completeDragLanding(draggedView, finalLocation);
				},
			});
		} else {
			this.setDragSession(undefined, false);
			this.liveDragBackdropController?.clear();
			this.draggedView = undefined;
			this.commitPageBrickTextures();
		}
		this.syncState();
	}

	private openFolder(folder: LauncherFolder, target: PageHitTarget | DockHitTarget) {
		if (this.folderSession) {
			if (this.folderSession.folder.id === folder.id && this.folderSession.phase === "closing") {
				this.startFolderTransition("opening");
			}
			return;
		}
		for (const view of this.folderCells()) this.clearSlotMotion(view);
		this.resetPageDotsVisibility("folder");
		this.overlaySpatialNodes.clear();
		for (const child of this.folderRoot.removeChildren()) child.destroy({ children: true });
		this.folderChildPages = [];
		this.folderPageViews = [];
		const origin: SlotLocation =
			target.kind === "dock"
				? { kind: "dock", slotIndex: target.slotIndex }
				: { kind: "page", pageIndex: target.pageIndex, slotIndex: target.slotIndex };
		// Source: original `FolderPageView.Q0()` creates the full-window
		// `gaussianbackground_folder` texture node. Normal themes resolve it via
		// `Utils.h()`; `FolderPageView.l()` only animates its color/alpha.
		const backdropTexture = this.themeBackdropRenderer?.resolveBackdrop(
			this.theme.assets.folder.backdrop,
		);
		if (!backdropTexture) throw new Error("Theme backdrop is not initialized");
		const backdrop = new Sprite(backdropTexture);
		backdrop.width = this.layout.viewport.width;
		backdrop.height = this.layout.viewport.height;
		this.folderBackdrop = backdrop;
		const contentRoot = new Container();
		const itemPages = readFolderLayout(
			this.folderLayouts,
			folder.id,
			folder.children,
			this.folderPageCapacity,
		);
		const pager = createFolderPagerForPages(itemPages.length, this.layout.folder.pageStride);
		const initialPageIndex = 0;
		const initialPager = finishFolderPage(pager, initialPageIndex);
		const openFolderView = createOpenFolderView(folder, pager.pageCount, this.theme, this.layout);
		const { bookcase, cover, dots, itemsRoot, itemsMask, title } = openFolderView;
		this.folderBookcase = bookcase;
		this.folderBookcaseCover = cover;
		this.folderDots = dots;
		this.folderItemsRoot = itemsRoot;
		this.folderItemsMask = itemsMask;
		this.folderTitle = title;
		const transitionPreview = createFolderTransitionPreview(folder, this.modeAssets, this.layout);
		this.folderTransitionPreview = transitionPreview;
		// Source: `FolderPageView.Q0()` assigns the transition bookcase `e0`
		// layer 88, between the opened bookcase (`c0`, layer 87) and the real
		// page Cells. Keep the surface below the moving icons; it must never
		// become a second icon owner or cover the 2x2/3x3 position handoff.
		openFolderView.root.addChildAt(transitionPreview, 1);
		contentRoot.addChild(openFolderView.root);
		this.folderRoot.addChild(backdrop, contentRoot);
		target.view.content.visible = false;

		this.folderChildPages = itemPages.map((items, pageIndex) => {
			const page = this.createFolderPageView(pageIndex)!;
			return items.map((child, slotIndex) => {
				if (!child) return undefined;
				const view = this.createCell(child, slotIndex, {
					contentMetrics: this.layout.folder.cellContentMetrics,
					brickSurface: "none",
				});
				const center = folderCellCenter(slotIndex, this.layout.folder);
				setCellPosition(view, center, 0);
				styleFolderChildView(view);
				attachCellView(view, page);
				return view;
			});
		});

		this.folderRoot.visible = true;
		this.folderSession = {
			folder,
			itemPages,
			origin,
			pager: initialPager,
			phase: "opening",
			sourceView: target.view,
			transitionPageIndex: initialPageIndex,
			visual: sampleFolderTransition(0, true),
		};
		this.syncFolderPagerDataset();
		this.applyFolderTransition(this.folderSession.visual, title);
		this.startFolderTransition("opening");
	}

	private setFolderPhase(phase: FolderPhase) {
		const session = this.folderSession;
		if (!session) return;
		session.phase = phase;
		if (phase !== "open") this.resetPageDotsVisibility("folder");
		if (this.folderDots) {
			setPageDotsAlpha(this.folderDots, this.folderDotsAlpha);
			if (phase !== "open") this.folderDots.root.visible = false;
		}
		this.syncFolderContentPresentation();
		this.app.canvas.dataset.folderPhase = phase;
		this.app.canvas.dataset.folderTransitioning = String(phase !== "open");
		if (phase === "closing") {
			delete this.app.canvas.dataset.folderOpen;
			delete this.app.canvas.dataset.folderContents;
			return;
		}
		this.app.canvas.dataset.folderOpen = session.folder.id;
		this.app.canvas.dataset.folderContents = session.itemPages
			.map((page) => page.map((item) => item?.id ?? "_").join(","))
			.join("|");
	}

	private startFolderTransition(direction: FolderTransitionDirection) {
		const session = this.folderSession;
		if (!session) return;
		this.scheduler?.stop("folder-overlay");
		if (direction === "closing") {
			this.stopFolderPageSettle();
			this.prepareFolderClosingPage();
		}
		this.setFolderPhase(direction);
		const run = beginFolderTransition(session.visual, direction);
		const finish = () => {
			if (this.folderSession !== session) return;
			if (direction === "opening") {
				this.setFolderPhase("open");
				this.syncState();
				return;
			}
			this.finishFolderClose(session);
		};
		if (run.durationMs === 0) {
			session.visual = sampleFolderTransitionRun(run, 0);
			finish();
			return;
		}

		const startedAt = performance.now();
		this.scheduler?.start("folder-overlay", (time) => {
			if (this.folderSession !== session || session.phase !== direction) return false;
			const elapsed = time - startedAt;
			session.visual = sampleFolderTransitionRun(run, elapsed);
			this.syncState();
			if (elapsed < run.durationMs) return true;
			finish();
			return false;
		});
	}

	private prepareFolderClosingPage() {
		const session = this.folderSession;
		if (!session) return;
		session.pager = freezeFolderPageForTransition(session.pager);
		session.transitionPageIndex = session.pager.pageIndex;
		this.syncFolderPagerDataset();
	}

	private syncFolderContentPresentation() {
		const session = this.folderSession;
		if (!session) return;
		const transitioning = session.phase !== "open" && session.phase !== "returning";
		if (this.folderItemsRoot && this.folderItemsMask) {
			setFolderItemsClip(this.folderItemsRoot, this.folderItemsMask, !transitioning);
		}
		this.folderPageViews.forEach((page, pageIndex) => {
			page.visible = !transitioning || pageIndex === session.transitionPageIndex;
		});
	}

	private applyFolderTransition(
		sample: ReturnType<typeof sampleFolderTransition>,
		title = this.folderTitle,
	) {
		const session = this.folderSession;
		const bookcase = this.folderBookcase;
		const cover = this.folderBookcaseCover;
		const transitionPreview = this.folderTransitionPreview;
		if (!session || !bookcase || !cover || !transitionPreview || !this.folderBackdrop) return;
		const origin = this.slotCenter(session.origin);
		const itemCount = session.folder.children.length;
		const panelCenter = {
			x: this.layout.viewport.width / 2,
			y: this.layout.viewport.height / 2,
		};
		// The source Cell already owns the original name-dependent icon offset.
		// Reuse that exact local translation so folder opening/closing cannot jump
		// when `SHOW_APP_NAME` selects 8px or 0px.
		const previewCenter = { x: origin.x, y: origin.y + session.sourceView.itemVisual.y };
		const bookcaseOrigin = {
			x: previewCenter.x,
			y: previewCenter.y - folderPreviewCenterOffsetY(this.layout, itemCount),
		};
		const previewTarget = {
			x: panelCenter.x,
			y: panelCenter.y + this.layout.mode.folderAnimation.previewTargetOffsetY,
		};
		const previewSize = folderPreviewSize(this.layout);
		const bookcaseStartScale = previewSize / (this.layout.folder.bookcaseWidth * 2);
		const bookcaseScale = bookcaseStartScale + (1 - bookcaseStartScale) * sample.bookcaseProgress;
		this.folderBackdrop.alpha = sample.backdropAlpha;
		bookcase.alpha = sample.bookcaseAlpha;
		const bookcasePoint = {
			x: bookcaseOrigin.x + (panelCenter.x - bookcaseOrigin.x) * sample.bookcaseProgress,
			y: bookcaseOrigin.y + (panelCenter.y - bookcaseOrigin.y) * sample.bookcaseProgress,
		};
		const transitionPreviewPoint = {
			x: previewCenter.x + (previewTarget.x - previewCenter.x) * sample.previewProgress,
			y: previewCenter.y + (previewTarget.y - previewCenter.y) * sample.previewProgress,
		};
		const transitionPreviewScale =
			1 + (this.layout.mode.folderAnimation.previewOpenScale - 1) * sample.previewProgress;
		this.applyScreenDepth(bookcase, bookcasePoint, bookcaseScale);
		cover.alpha = sample.coverAlpha;
		this.applyScreenDepth(cover, bookcasePoint, bookcaseScale);
		transitionPreview.alpha = sample.previewAlpha;
		this.applyScreenDepth(transitionPreview, transitionPreviewPoint, transitionPreviewScale);
		for (const { view, pageIndex } of this.folderCellEntries()) {
			// Source: `FolderPageView.a(boolean, boolean)` animates each Cell's
			// position/scale while only its name and auxiliary child nodes fade.
			// The icon itself remains the sole moving owner until the desktop
			// folder preview takes over on the completion frame.
			view.container.alpha = 1;
			view.content.alpha = 1;
			view.label.alpha =
				(view.theme.tokens.folderChildLabel.alpha ?? 1) *
				folderChildDetailsAlpha(
					session.phase,
					pageIndex === session.transitionPageIndex,
					sample.childDetailsAlpha,
				);
		}
		if (session.phase === "open" || session.phase === "returning") {
			if (title) title.alpha = sample.titleAlpha;
			return;
		}
		const childStartScale = folderChildClosedScale(this.layout, itemCount);
		this.folderCellEntries().forEach(({ view, pageIndex, slotIndex }) => {
			if (pageIndex !== session.transitionPageIndex) return;
			const previewOffset = folderPreviewIconCenter(this.layout, itemCount, slotIndex);
			const start = {
				x:
					previewCenter.x +
					previewOffset.x -
					pageIndex * this.layout.folder.pageStride -
					session.pager.pageOffset,
				y: previewCenter.y + previewOffset.y,
			};
			const end = folderCellCenter(slotIndex, this.layout.folder);
			const screenPoint = {
				x: start.x + (end.x - start.x) * sample.childProgress,
				y: start.y + (end.y - start.y) * sample.childProgress,
			};
			const depthScale = childStartScale + (1 - childStartScale) * sample.childProgress;
			setCellScreenPosition(
				view,
				screenPoint,
				depthForPerspectiveScale(depthScale, this.layout.camera),
			);
		});
		if (title) title.alpha = sample.titleAlpha;
	}

	private beginFolderPageGesture(time: number) {
		const session = this.folderSession;
		if (!session || session.phase !== "open") return;
		this.stopFolderPageSettle();
		session.pager = beginFolderPageDrag(session.pager, {
			x: this.pointerStart.x,
			time,
		});
	}

	private updateFolderPageGesture(time: number) {
		const session = this.folderSession;
		if (!session || session.phase !== "open") return;
		session.pager = dragFolderPage(session.pager, {
			x: this.pointerCurrent.x,
			time,
		});
		this.syncFolderPagerDataset();
		this.syncState();
	}

	private settleFolderPageGesture(time: number, cancelled = false) {
		const session = this.folderSession;
		if (!session || session.phase !== "open") return;
		const targetPage = folderPageTarget(
			session.pager,
			{ x: this.pointerCurrent.x, time },
			cancelled,
		);
		this.startFolderPageSettle(targetPage, "pointer");
	}

	private stopFolderPageSettle() {
		this.scheduler?.stop("folder-page-settle");
		this.folderPageSettleTarget = undefined;
		this.folderPageSettleSource = undefined;
	}

	private startFolderPageSettle(targetPage: number, source: "pointer" | "semantic") {
		const session = this.folderSession;
		if (
			!session ||
			session.phase !== "open" ||
			targetPage < 0 ||
			targetPage >= session.pager.pageCount
		) {
			return;
		}
		this.stopFolderPageSettle();
		const startOffset = session.pager.pageOffset;
		const targetOffset = -targetPage * session.pager.pageStride;
		const startedAt = performance.now();
		this.folderPageSettleTarget = targetPage;
		this.folderPageSettleSource = source;
		// Pointer paging already starts this track when the horizontal gesture
		// takes ownership; the semantic command has no equivalent takeover frame.
		if (source === "semantic") this.animatePageDotsVisibility("folder", "appearing");
		this.syncState();
		const finish = () => {
			if (this.folderSession !== session) return;
			session.pager = finishFolderPage(session.pager, targetPage);
			this.folderPageSettleTarget = undefined;
			this.folderPageSettleSource = undefined;
			this.syncFolderPagerDataset();
			this.animatePageDotsVisibility("folder", "retiring");
			this.syncState();
		};
		if (!this.scheduler) {
			finish();
			return;
		}
		this.scheduler?.start("folder-page-settle", (time) => {
			if (this.folderSession !== session || session.phase !== "open") return false;
			const progress = Math.min(1, (time - startedAt) / ORIGINAL_INTERACTION.pagerSettleDurationMs);
			const pageOffset = startOffset + (targetOffset - startOffset) * cubicOut(progress);
			session.pager = {
				...session.pager,
				pageOffset,
				rawPageOffset: pageOffset,
			};
			this.syncFolderPagerDataset();
			this.syncState();
			if (progress < 1) return true;
			finish();
			return false;
		});
	}

	private startFolderClosePageReturn() {
		const session = this.folderSession;
		if (!session) return;
		this.stopFolderPageSettle();
		session.pager = beginFolderPageDrag(session.pager);
		const startOffset = session.pager.pageOffset;
		if (startOffset === 0) {
			session.pager = finishFolderPage(session.pager, 0);
			session.transitionPageIndex = 0;
			this.syncFolderPagerDataset();
			this.startFolderTransition("closing");
			return;
		}

		// Source: user-observed original behavior returns a later opened folder
		// page to page zero before the close transition begins. Reuse the recovered
		// folder pager's 300ms Cubic.Out settle track; do not sample any close track
		// while this input-locked phase owns the page offset.
		this.setFolderPhase("returning");
		const startedAt = performance.now();
		this.scheduler?.start("folder-close-page-return", (time) => {
			if (this.folderSession !== session || session.phase !== "returning") return false;
			const progress = Math.min(1, (time - startedAt) / ORIGINAL_INTERACTION.pagerSettleDurationMs);
			const pageOffset = startOffset * (1 - cubicOut(progress));
			session.pager = {
				...session.pager,
				pageOffset,
				rawPageOffset: pageOffset,
			};
			this.syncFolderPagerDataset();
			this.syncState();
			if (progress < 1) return true;
			session.pager = finishFolderPage(session.pager, 0);
			session.transitionPageIndex = 0;
			this.syncFolderPagerDataset();
			this.startFolderTransition("closing");
			return false;
		});
	}

	private syncFolderPagerDataset() {
		const pager = this.folderSession?.pager;
		if (!pager) {
			delete this.app.canvas.dataset.folderPageIndex;
			delete this.app.canvas.dataset.folderPageOffset;
			return;
		}
		this.app.canvas.dataset.folderPageIndex = String(pager.pageIndex);
		this.app.canvas.dataset.folderPageOffset = pager.pageOffset.toFixed(2);
	}

	private closeFolder() {
		if (
			!this.folderSession ||
			this.folderSession.phase === "returning" ||
			this.folderSession.phase === "closing" ||
			this.folderDragSession ||
			this.draggedView
		) {
			return;
		}
		this.startFolderClosePageReturn();
	}

	private finishFolderClose(session: FolderSession) {
		if (this.folderSession !== session) return;
		this.resetPageDotsVisibility("folder");
		session.sourceView.content.visible = true;
		this.folderRoot.visible = false;
		for (const view of this.folderCells()) this.clearSlotMotion(view);
		this.folderTitle = undefined;
		this.folderBackdrop = undefined;
		this.folderBookcase = undefined;
		this.folderBookcaseCover = undefined;
		this.folderDots = undefined;
		this.folderItemsRoot = undefined;
		this.folderItemsMask = undefined;
		this.folderPageViews = [];
		this.folderChildPages = [];
		this.folderTransitionPreview = undefined;
		this.overlaySpatialNodes.clear();
		this.folderSession = undefined;
		this.syncFolderPagerDataset();
		delete this.app.canvas.dataset.folderPhase;
		this.app.canvas.dataset.folderTransitioning = "false";
		this.syncState();
	}

	private resetPointer() {
		const wasDragging = this.pointerMode === "dragging";
		this.clearLongPress();
		this.updateTrashTarget(false);
		// Drag completion owns the lift/fall animation. Pointer cleanup must not
		// overwrite its scale (or the still-running landing visual transaction).
		if (!wasDragging) this.setPressed(this.pressedTarget, false);
		this.pressedTarget = undefined;
		this.activePointerId = undefined;
		this.pointerMode = "idle";
		this.pointerScope = "desktop";
		this.currentDragGrabOffset = { x: 0, y: 0 };
		this.app.canvas.dataset.gesture = "idle";
		// Pointer cleanup is an interaction-owner transition even when no render
		// model event follows (notably trash deletion and zero-distance landing).
		// Publish only the semantic projection; stable keys suppress no-op taps.
		this.publishSemanticProjection();
	}

	private readonly onPointerDown = (event: PointerEvent) => {
		const appLaunchPhase = this.appLaunchController?.frame.phase;
		if (
			(appLaunchPhase !== undefined &&
				appLaunchPhase !== "desktop" &&
				appLaunchPhase !== "closing") ||
			this.activePointerId !== undefined ||
			this.draggedView ||
			this.programmaticPageSource === "semantic" ||
			this.folderPageSettleSource === "semantic"
		) {
			return;
		}
		const snapshot = this.actor.getSnapshot();
		this.pointerStart = this.localPoint(event);
		this.pointerCurrent = this.pointerStart;
		this.pointerScope = folderPointerScope(
			this.folderSession?.phase,
			this.isPointInsideOpenFolder(this.pointerStart),
		);
		const pagerWasSettling =
			this.pointerScope === "desktop" && snapshot.matches({ pager: "settling" });
		if (this.pointerScope === "desktop") {
			this.scheduler?.stop("pager-settle");
			if (pagerWasSettling) this.settlePageTimeline = undefined;
			const dotWasSliding = this.stopDesktopDotSlide(snapshot.context.pageOffset);
			if (dotWasSliding && !pagerWasSettling) this.animateDotPagingDepth(false);
		}
		this.activePointerId = event.pointerId;
		this.app.canvas.setPointerCapture(event.pointerId);
		this.pointerMode = pagerWasSettling ? "paging" : "candidate";
		if (pagerWasSettling) {
			this.beginPageMotionEffectRun(event.timeStamp);
			this.animatePagingDepth(true);
		}
		this.pressedTarget = !pagerWasSettling ? this.hitTest(this.pointerStart) : undefined;
		this.setPressed(this.pressedTarget, true);
		this.app.canvas.dataset.gesture = this.pointerMode;
		if (this.pointerScope === "desktop") {
			this.actor.send({
				type: "POINTER_DOWN",
				x: this.pointerStart.x,
				time: event.timeStamp,
				currentOffset: snapshot.context.pageOffset,
			});
		} else if (this.pointerScope === "folder-page") {
			this.beginFolderPageGesture(event.timeStamp);
		}
		if (
			appLaunchPhase !== "closing" &&
			((this.pointerScope === "desktop" && !this.folderSession) ||
				(this.pointerScope === "folder-page" && this.pressedTarget?.kind === "folder-child"))
		) {
			this.scheduleLongPress();
		}
	};

	private readonly onPointerMove = (event: PointerEvent) => {
		if (event.pointerId !== this.activePointerId) return;
		this.pointerCurrent = this.localPoint(event);
		if (this.pointerMode === "dragging") {
			this.moveDraggedView(this.pointerCurrent);
			return;
		}
		if (this.pointerScope === "folder-page") {
			if (
				this.pointerMode === "candidate" &&
				isHorizontalGesture(this.pointerStart, this.pointerCurrent)
			) {
				this.clearLongPress();
				this.setPressed(this.pressedTarget, false);
				this.pointerMode = "paging";
				this.animatePageDotsVisibility("folder", "appearing");
				this.app.canvas.dataset.gesture = "folder-paging";
			} else if (
				this.pointerMode === "candidate" &&
				distanceBetween(this.pointerStart, this.pointerCurrent) > GESTURE_SLOP
			) {
				this.clearLongPress();
				this.setPressed(this.pressedTarget, false);
			}
			if (this.pointerMode === "paging") {
				this.updateFolderPageGesture(event.timeStamp);
			} else if (this.folderSession?.phase === "open") {
				this.folderSession.pager = sampleFolderPagePointer(this.folderSession.pager, {
					x: this.pointerCurrent.x,
					time: event.timeStamp,
				});
			}
			return;
		}
		if (this.pointerScope === "folder-overlay") {
			if (distanceBetween(this.pointerStart, this.pointerCurrent) > GESTURE_SLOP) {
				this.setPressed(this.pressedTarget, false);
			}
			return;
		}
		if (this.pointerMode === "candidate") {
			if (isHorizontalGesture(this.pointerStart, this.pointerCurrent)) {
				this.clearLongPress();
				this.setPressed(this.pressedTarget, false);
				this.pointerMode = "paging";
				this.beginPageMotionEffectRun(event.timeStamp);
				this.animatePagingDepth(true);
				this.app.canvas.dataset.gesture = "paging";
			} else if (distanceBetween(this.pointerStart, this.pointerCurrent) > GESTURE_SLOP) {
				this.clearLongPress();
				this.setPressed(this.pressedTarget, false);
			}
		}
		this.actor.send({
			type: "POINTER_MOVE",
			x: this.pointerCurrent.x,
			time: event.timeStamp,
			dragging: this.pointerMode === "paging",
		});
	};

	private readonly onPointerUp = (event: PointerEvent) => {
		if (event.pointerId !== this.activePointerId) return;
		this.pointerCurrent = this.localPoint(event);
		if (this.pointerMode === "dragging") {
			if (this.folderDragSession) this.finishFolderDrag();
			else this.finishDrag();
			this.resetPointer();
			return;
		}
		if (this.pointerScope === "folder-page") {
			const tappedTarget =
				this.pointerMode === "candidate" &&
				this.pressedTarget?.kind === "folder-child" &&
				distanceBetween(this.pointerStart, this.pointerCurrent) <= GESTURE_SLOP
					? this.pressedTarget
					: undefined;
			if (this.pointerMode === "paging") this.settleFolderPageGesture(event.timeStamp);
			else this.animatePageDotsVisibility("folder", "retiring");
			this.resetPointer();
			if (tappedTarget) this.requestAppOpen(tappedTarget, performance.now());
			return;
		}
		if (this.pointerScope === "folder-overlay") {
			const isTap =
				this.pointerMode === "candidate" &&
				distanceBetween(this.pointerStart, this.pointerCurrent) <= GESTURE_SLOP;
			if (isTap && !this.isPointInsideOpenFolder(this.pointerCurrent)) {
				this.closeFolder();
			}
			this.resetPointer();
			return;
		}

		const isTap =
			this.pointerMode === "candidate" &&
			this.pressedTarget !== undefined &&
			distanceBetween(this.pointerStart, this.pointerCurrent) <= GESTURE_SLOP;
		this.actor.send({
			type: "POINTER_UP",
			x: this.pointerCurrent.x,
			time: event.timeStamp,
			dragging: this.pointerMode === "paging",
		});
		let tappedTarget: HitTarget | undefined;
		if (isTap && isLauncherFolder(this.pressedTarget!.view.item)) {
			this.actor.send({ type: "SETTLE_DONE" });
			const target = this.pressedTarget!;
			const folder = target.view.item;
			if (target.kind !== "folder-child" && isLauncherFolder(folder)) {
				this.openFolder(folder, target);
			}
		} else if (isTap) {
			this.actor.send({ type: "SETTLE_DONE" });
			if (!isLauncherFolder(this.pressedTarget!.view.item)) {
				tappedTarget = this.pressedTarget;
			}
		} else {
			this.startSettle();
		}
		this.resetPointer();
		if (tappedTarget) this.requestAppOpen(tappedTarget, performance.now());
	};

	private readonly onPointerCancel = (event: PointerEvent) => {
		if (event.pointerId !== this.activePointerId) return;
		this.pointerCurrent = this.localPoint(event);
		if (this.pointerMode === "dragging") {
			if (this.folderDragSession) this.finishFolderDrag();
			else this.finishDrag();
		} else if (this.pointerScope !== "desktop") {
			this.setPressed(this.pressedTarget, false);
			if (this.pointerScope === "folder-page" && this.pointerMode === "paging") {
				this.settleFolderPageGesture(event.timeStamp, true);
			}
		} else {
			this.actor.send({
				type: "POINTER_CANCEL",
				x: this.pointerCurrent.x,
				time: event.timeStamp,
			});
			this.startSettle();
		}
		this.resetPointer();
	};
}
