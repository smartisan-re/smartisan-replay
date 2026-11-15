import type { SlotTransitionBatch } from "../interaction/slots";
import type { SlotMotionPresentationMode } from "../theme/contract";
import { ease, type EasingName } from "./easing";

export interface MotionPoint {
	x: number;
	y: number;
	z: number;
}

export type SlotMotionPhase =
	| "reorder"
	| "landing"
	| "dock-avoid-enter"
	| "dock-avoid-exit"
	| "dock-area-relayout";
export type SlotMotionPath = "inline" | "row-wrap" | "page-wrap" | "direct";

export interface SlotMotionRequest {
	from: MotionPoint;
	to: MotionPoint;
	startedAt: number;
	delayMs?: number;
	phase: SlotMotionPhase;
	path: SlotMotionPath;
	presentationMode: SlotMotionPresentationMode;
	fromPresentation?: SlotMotionPresentation;
}

export interface SlotMotionSample {
	position: MotionPoint;
	done: boolean;
	/** Whether original `Cell.q(false)` has handed this Cell out of PageView's brick batch. */
	detachedFromPageBatch: boolean;
}

export interface SlotMotionPresentation {
	scale: number;
	colorMultiplier: number;
}

/**
 * Owns the complete timing contract for slot motion. A future spring implementation
 * can implement this interface without changing desktop, Dock, or folder consumers.
 */
export interface SlotMotionRun {
	sample(time: number): SlotMotionSample;
	samplePresentation(time: number): SlotMotionPresentation;
}

export interface SlotMotionStrategy {
	readonly id: string;
	plan<Key>(batch: SlotTransitionBatch<Key>, options: GridStaggerOptions<Key>): SlotMotionPlan<Key>;
	create(request: SlotMotionRequest): SlotMotionRun;
}

interface OriginalTimelineState extends Required<Omit<SlotMotionRequest, "delayMs">> {
	delayMs: number;
	durationMs: number;
	easing: EasingName;
}

export const ORIGINAL_SLOT_MOTION = {
	durationMs: 400,
	inlineStaggerMs: 20,
	wrapStaggerMs: 40,
	// Source: `MultiPageAnimation`, `MultiPageHasEmptyCellAnimation` and the
	// revert variant use scale 0.88 / color 0.7 for the textured/non-transparent
	// row-wrap branch. Their
	// transparent branch instead reaches scale 0.001 at frame 13.333333, holds
	// through 26.666666, and restores by frame 40 without color modulation.
	texturedWrapScale: 0.88,
	texturedWrapColor: 0.7,
	transparentWrapScale: 0.001,
	transparentWrapDownEnd: 13.333333 / 40,
	transparentWrapUpStart: 26.666666 / 40,
	// Source: page/Dock long-press handlers schedule
	// `RELAYOUT_BY_LONG_PRESSED` at 0.2s and `RELAYOUT_BY_UP` at 0.3s.
	dockAvoidEnterDurationMs: 200,
	dockAvoidExitDurationMs: 300,
	// Source: `DockViewAnimation.k()` (`RELAYOUT_BY_ENTER_OR_EXIT_CELL_AREA`)
	// moves every non-dragged Dock Cell with interpolator 14 for the 0.1s
	// duration supplied by `CellStatusForPage` / `CellStatusForDock`.
	dockAreaRelayoutDurationMs: 100,
} as const;

function originalTimelineProfile(phase: SlotMotionPhase) {
	if (phase === "dock-avoid-enter") {
		return {
			durationMs: ORIGINAL_SLOT_MOTION.dockAvoidEnterDurationMs,
			easing: "CUBIC_OUT" as const,
		};
	}
	if (phase === "dock-avoid-exit") {
		return {
			durationMs: ORIGINAL_SLOT_MOTION.dockAvoidExitDurationMs,
			easing: "CUBIC_OUT" as const,
		};
	}
	if (phase === "dock-area-relayout") {
		return {
			durationMs: ORIGINAL_SLOT_MOTION.dockAreaRelayoutDurationMs,
			easing: "CUBIC_OUT" as const,
		};
	}
	return {
		durationMs: ORIGINAL_SLOT_MOTION.durationMs,
		// SwitchPageAnimation uses interpolator 15 (Cubic.InOut). The final
		// SwitchPageNode return uses interpolator 14 (Cubic.Out).
		easing: phase === "reorder" ? ("CUBIC_IN_OUT" as const) : ("CUBIC_OUT" as const),
	};
}

function sampleOriginalTimeline(state: OriginalTimelineState, time: number) {
	const { elapsedMs, progress } = originalTimelineProgress(state, time);
	const weight = ease(state.easing, progress);
	return {
		position: {
			x: state.from.x + (state.to.x - state.from.x) * weight,
			y: state.from.y + (state.to.y - state.from.y) * weight,
			z: state.from.z + (state.to.z - state.from.z) * weight,
		},
		done: elapsedMs >= state.durationMs,
		// Source: `AnimationController.q.e()` calls `Cell.q(false)` when the
		// delayed animation actually starts; `q.f()` restores it on completion.
		detachedFromPageBatch:
			state.phase === "reorder" &&
			(state.path === "row-wrap" || state.path === "page-wrap") &&
			elapsedMs >= 0 &&
			elapsedMs < state.durationMs,
	};
}

function originalTimelineProgress(state: OriginalTimelineState, time: number) {
	const elapsedMs = time - state.startedAt - state.delayMs;
	return {
		elapsedMs,
		progress: Math.min(1, Math.max(0, elapsedMs / state.durationMs)),
	};
}

function mix(from: number, to: number, weight: number) {
	return from + (to - from) * weight;
}

function restorePresentation(state: OriginalTimelineState, progress: number) {
	const weight = ease("CUBIC_OUT", progress);
	return {
		scale: mix(state.fromPresentation.scale, 1, weight),
		colorMultiplier: mix(state.fromPresentation.colorMultiplier, 1, weight),
	};
}

function sampleOriginalPresentation(state: OriginalTimelineState, time: number) {
	const { progress } = originalTimelineProgress(state, time);
	if (state.phase !== "reorder" || state.path !== "row-wrap") {
		return restorePresentation(state, progress);
	}

	if (state.presentationMode === "transparent") {
		const downEnd = ORIGINAL_SLOT_MOTION.transparentWrapDownEnd;
		const upStart = ORIGINAL_SLOT_MOTION.transparentWrapUpStart;
		if (progress < downEnd) {
			return {
				scale: mix(
					state.fromPresentation.scale,
					ORIGINAL_SLOT_MOTION.transparentWrapScale,
					ease("CUBIC_IN", progress / downEnd),
				),
				colorMultiplier: mix(
					state.fromPresentation.colorMultiplier,
					1,
					ease("CUBIC_OUT", progress / downEnd),
				),
			};
		}
		if (progress < upStart) {
			return { scale: ORIGINAL_SLOT_MOTION.transparentWrapScale, colorMultiplier: 1 };
		}
		return {
			scale: mix(
				ORIGINAL_SLOT_MOTION.transparentWrapScale,
				1,
				ease("CUBIC_OUT", (progress - upStart) / (1 - upStart)),
			),
			colorMultiplier: 1,
		};
	}

	if (progress < 0.5) {
		const weight = ease("CUBIC_IN", progress / 0.5);
		return {
			scale: mix(state.fromPresentation.scale, ORIGINAL_SLOT_MOTION.texturedWrapScale, weight),
			colorMultiplier: mix(
				state.fromPresentation.colorMultiplier,
				ORIGINAL_SLOT_MOTION.texturedWrapColor,
				weight,
			),
		};
	}
	const weight = ease("CUBIC_OUT", (progress - 0.5) / 0.5);
	return {
		scale: mix(ORIGINAL_SLOT_MOTION.texturedWrapScale, 1, weight),
		colorMultiplier: mix(ORIGINAL_SLOT_MOTION.texturedWrapColor, 1, weight),
	};
}

export const originalSlotMotionStrategy: SlotMotionStrategy = {
	id: "original-timeline",
	plan: planOriginalSlotMotion,
	create(request) {
		const state: OriginalTimelineState = {
			...request,
			delayMs: Math.max(0, request.delayMs ?? 0),
			fromPresentation: request.fromPresentation ?? { scale: 1, colorMultiplier: 1 },
			...originalTimelineProfile(request.phase),
		};
		return {
			sample: (time) => sampleOriginalTimeline(state, time),
			samplePresentation: (time) => sampleOriginalPresentation(state, time),
		};
	},
};

export interface GridStaggerOptions<Key> {
	columns: number;
	excluded?: ReadonlySet<Key>;
}

export interface PlannedSlotMotion {
	delayMs?: number;
	path: SlotMotionPath;
	phase: SlotMotionPhase;
}

export interface SlotMotionPlan<Key> {
	motions: ReadonlyMap<Key, PlannedSlotMotion>;
}

/**
 * Reproduces SwitchPageAnimation's two independent stagger lanes. Items that
 * cross a row boundary use 40 ms; inline items use 20 ms. Both counters restart
 * for each original page, and the actively dragged item is excluded by callers.
 */
function planOriginalGridStagger<Key>(
	batch: SlotTransitionBatch<Key>,
	options: GridStaggerOptions<Key>,
) {
	const motions = new Map<Key, PlannedSlotMotion>();
	const laneCounts = new Map<string, number>();
	for (const transition of batch.transitions) {
		if (options.excluded?.has(transition.item)) continue;
		if (
			transition.from.kind !== "page" ||
			transition.to.kind !== "page" ||
			batch.direction === "direct"
		) {
			motions.set(transition.item, { path: "direct", phase: "reorder" });
			continue;
		}
		const from = transition.from;
		const direction = batch.direction;
		const crossesRowBoundary =
			direction === "toward-start"
				? from.slotIndex % options.columns === 0
				: (from.slotIndex + 1) % options.columns === 0;
		const lane = crossesRowBoundary ? "wrap" : "inline";
		const counterKey = `${direction}:${from.pageIndex}:${lane}`;
		const count = laneCounts.get(counterKey) ?? 0;
		motions.set(transition.item, {
			delayMs:
				count *
				(crossesRowBoundary
					? ORIGINAL_SLOT_MOTION.wrapStaggerMs
					: ORIGINAL_SLOT_MOTION.inlineStaggerMs),
			path:
				from.pageIndex !== transition.to.pageIndex
					? "page-wrap"
					: crossesRowBoundary
						? "row-wrap"
						: "inline",
			phase: "reorder",
		});
		laneCounts.set(counterKey, count + 1);
	}
	return motions;
}

function planOriginalSlotMotion<Key>(
	batch: SlotTransitionBatch<Key>,
	options: GridStaggerOptions<Key>,
): SlotMotionPlan<Key> {
	return { motions: planOriginalGridStagger(batch, options) };
}

/**
 * Applies a plan without touching active runs omitted from the batch. Scene layout
 * may still visit every Cell for parenting and styling, but only this boundary may
 * retarget slot motion.
 */
export function applySlotMotionPlan<Key>(
	plan: SlotMotionPlan<Key>,
	retarget: (item: Key, motion: Readonly<PlannedSlotMotion>) => void,
) {
	for (const [item, motion] of plan.motions) retarget(item, motion);
}
