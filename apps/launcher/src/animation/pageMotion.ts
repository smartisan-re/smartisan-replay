import type { PerspectiveCamera, SpatialNode } from "../layout/spatial";
import type { PageEffectDefinition, PageEffectId } from "./pageEffectCatalog";
export type PageProjectionMode = "affine" | "projective";
/** Per-slot affine presentation is not exposed until it has a real render backend. */
export type SlotProjectionMode = "inherit-page" | "projective";
export type PageMotionPhase = "idle" | "tracking" | "settling" | "programmatic";

export interface PageMotionTimeline {
	phase: PageMotionPhase;
	/** Raw time progress is supplied for effects whose settle tracks are staggered. */
	progress?: number;
	fromOffset?: number;
	toOffset?: number;
}

export interface PageMotionSlot {
	slotIndex: number;
	row: number;
	column: number;
	center: Readonly<{ x: number; y: number }>;
	size: Readonly<{ width: number; height: number }>;
}

export interface PageMotionAppearance {
	/** Original rotate-icon material base tone resolved by the active theme. */
	rotateIconBackgroundTone: number;
	/** Original split-icon material base tone resolved by the active theme. */
	splitIconBackgroundTone: number;
	/** Original gather-icon material base tone resolved by the active theme. */
	gatherIconBackgroundTone: number;
	/** Original rotate-page material base tone resolved by the active theme. */
	rotatePageBackgroundTone: number;
	/** Original louver material base tone resolved by the active theme. */
	louverBackgroundTone: number;
}

export interface PageMotionContext {
	/** Device-profile camera before an effect optionally recentres it on the page surface. */
	camera: Readonly<PerspectiveCamera>;
	pageCount: number;
	/** Stable logical page at the start of the current pager interaction. */
	anchorPageIndex: number;
	pageOffset: number;
	pageStride: number;
	/** Original pointer-down point in Launcher design coordinates. */
	gestureOrigin: Readonly<{ x: number; y: number }>;
	surface: Readonly<{
		center: Readonly<{ x: number; y: number }>;
		size: Readonly<{ width: number; height: number }>;
	}>;
	slots: readonly PageMotionSlot[];
	appearance: Readonly<PageMotionAppearance>;
	/** Original value-0 interaction depth; effects must opt in before consuming it. */
	horizontalSinkDepth: number;
	timeline: Readonly<PageMotionTimeline>;
	/** Opaque interaction state owned by the active effect's optional run. */
	effectState?: Readonly<PageMotionEffectState>;
}

export type PageMotionEffectState =
	| Readonly<{
			effectId: "split-icon";
			pivotPage: number;
			/** Row selection is fixed by the fresh interaction's original down point. */
			touchOriginY: number;
			/** Current Cell split used by the slot geometry in this sample. */
			splitX: number;
			/**
			 * Split value captured before the tracking update. The original computes
			 * pageSpan first, then advances mPreSplitX for Cell positions in that frame.
			 */
			pageSpanSplitX: number;
	  }>
	| Readonly<{
			effectId: "gather-icon";
			/** Base updateVisiblePage(false) pivot retained across settle interruption. */
			pivotPage: number;
	  }>;

export interface PageMotionEffectRunSample {
	pageOffset: number;
	pageStride: number;
	gestureOrigin: Readonly<{ x: number; y: number }>;
	timeMs: number;
	timeline: Readonly<PageMotionTimeline>;
}

/**
 * Effect-local state for algorithms that cannot be recovered from the current
 * page offset alone. The scene owns its lifetime; render adapters stay total
 * frame consumers and never retain gesture history.
 */
export interface PageMotionEffectRun {
	sample(input: Readonly<PageMotionEffectRunSample>): Readonly<PageMotionEffectState>;
}

export type PageMotionDepthFeedback = "original-horizontal-sink" | "none";

export type PageMotionPageSource = "desktop-page" | "boundary-empty";

export interface PageMotionSurfaceLighting {
	kind: "original-directional";
	lightDirection: Readonly<{ x: number; y: number; z: number }>;
}

export interface PageMotionPageFrame {
	/** Logical motion index; boundary-empty frames use -1 or pageCount. */
	pageIndex: number;
	/** Selects a stable render source without creating a logical desktop page. */
	source: PageMotionPageSource;
	pose: SpatialNode;
	visible: boolean;
	alpha: number;
	renderOrder: number;
	surfaceLighting?: Readonly<PageMotionSurfaceLighting>;
}

export type PageMotionSurfaceShadowFrame =
	| {
			kind: "rotate-page-fold";
			pageIndices: readonly [number, number];
	  }
	| {
			kind: "louver-columns";
			/** Current-face angle for each physical grid column. */
			columnAngles: readonly Readonly<{ column: number; angle: number }>[];
	  };

/** A slot pose uses the same launcher world coordinates as its owning page. */
export interface PageMotionSlotFrame {
	/** Logical motion index; boundary-empty frames use -1 or pageCount. */
	pageIndex: number;
	/** Resolves the captured source independently from the logical motion index. */
	source: PageMotionPageSource;
	slotIndex: number;
	pose: SpatialNode;
	visible: boolean;
	alpha: number;
	renderOrder: number;
	/** Original per-Cell modular color multiplier; Alpha remains independent. */
	colorMultiplier?: number;
	/** Original Cell outer shadow moves with this slot but is rendered separately. */
	outerShadow?: Readonly<{ alpha: number }>;
	/** Uses the same original model-space light contract as a whole-page surface. */
	surfaceLighting?: Readonly<PageMotionSurfaceLighting>;
}

/** Supplementary four-sided Cell body used by original value 1. */
export interface PageMotionSlotBodyFrame {
	kind: "rotate-icon-cuboid";
	slotIndex: number;
	pose: SpatialNode;
	size: Readonly<{ width: number; height: number; depth: number }>;
	visible: boolean;
	alpha: number;
	renderOrder: number;
	/** Original 90-sample projected shadow mesh and its material Alpha. */
	shadow: Readonly<{ sampleIndex: number; alpha: number }>;
}

export type PageMotionAuxiliaryFrame =
	| { kind: "background-tone"; multiplier: number }
	| { kind: "page-edge-shadows"; alpha: number }
	| {
			kind: "color-overlay";
			color: number;
			alpha: number;
			/** Uses the same painter-order coordinate as page frames. */
			renderOrder: number;
	  };

export interface PageMotionRenderRequirements {
	pageProjection: PageProjectionMode;
	slotProjection: SlotProjectionMode;
	/**
	 * Web composition of geometry that projects outside the desktop page plane.
	 * Original SMEngine resolves this against z=0 chrome with a shared depth
	 * buffer; the painter backend must opt the projective surface into a higher
	 * root without moving its negative-Z surface shadow with it.
	 */
	pageOverflow?: "over-chrome";
	/** Prepares the theme-owned Cell outer-shadow presentation pool. */
	slotOuterShadow?: boolean;
}

/**
 * A total render sample for the desktop pager. Effects sample every page at
 * once because the original animations coordinate the current and adjacent
 * pages, and some effects replace page motion with per-slot motion.
 */
export interface PageMotionFrame {
	effectId: PageEffectId;
	/** Resolved device camera; individual effects may return a page-centred copy. */
	camera: Readonly<PerspectiveCamera>;
	requirements: Readonly<PageMotionRenderRequirements>;
	pages: readonly PageMotionPageFrame[];
	slots: readonly PageMotionSlotFrame[];
	/** Effect-owned physical bodies supplementing front/back slot planes. */
	slotBodies: readonly PageMotionSlotBodyFrame[];
	surfaceShadow?: Readonly<PageMotionSurfaceShadowFrame>;
	auxiliaries: readonly PageMotionAuxiliaryFrame[];
}

export interface PageMotionStrategy {
	readonly definition: PageEffectDefinition;
	/** Declares whether paging starts the value-0 page-only sink timeline. */
	readonly depthFeedback: PageMotionDepthFeedback;
	/** Gesture-release settle duration recovered for this concrete effect. */
	readonly settleDurationMs: number;
	/**
	 * Optional stable GPU resources prepared outside the first active gesture
	 * frame. This is a render-lifecycle hint only; it cannot change sampling.
	 */
	readonly prewarmRequirements?: Readonly<PageMotionRenderRequirements>;
	/** Optional path-dependent interaction state; pure effects omit this hook. */
	createEffectRun?(
		initial: Readonly<PageMotionEffectRunSample>,
		previous?: Readonly<PageMotionEffectState>,
	): PageMotionEffectRun;
	sample(context: Readonly<PageMotionContext>): PageMotionFrame;
}
