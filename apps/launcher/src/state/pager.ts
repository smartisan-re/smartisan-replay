import { assign, createActor, setup } from "xstate";
import {
	advanceOriginalPager,
	appendPagerSample,
	applyOriginalEdgeResistance,
	originalHorizontalVelocity,
	resolveOriginalTargetPage,
	type PagerPointerSample,
} from "../interaction/pagerPolicy";
import { DESIGN_WIDTH } from "../layout/design";

export interface LauncherContext {
	pageStride: number;
	pageCount: number;
	pageIndex: number;
	targetPage: number;
	pageOffset: number;
	rawPageOffset: number;
	pointerSamples: PagerPointerSample[];
	releaseVelocity: number;
	introElapsedMs: number;
}

export type LauncherEvent =
	| { type: "INTRO_FRAME"; elapsedMs: number }
	| { type: "INTRO_FINISHED" }
	| { type: "POINTER_DOWN"; x: number; time: number; currentOffset: number }
	| { type: "POINTER_MOVE"; x: number; time: number; dragging: boolean }
	| { type: "POINTER_UP"; x: number; time: number; dragging: boolean }
	| { type: "POINTER_CANCEL"; x: number; time: number }
	| { type: "POINTER_ABORT" }
	| { type: "SET_PAGE_COUNT"; pageCount: number; pageIndex?: number }
	| { type: "SETTLE_FRAME"; offset: number }
	| { type: "SETTLE_DONE" }
	| { type: "DRAG_PAGE_FRAME"; offset: number }
	| { type: "DRAG_PAGE_DONE"; pageIndex: number };

export function clampPage(index: number, pageCount: number): number {
	return Math.max(0, Math.min(pageCount - 1, index));
}

export function applyEdgeResistance(
	offset: number,
	pageCount: number,
	pageStride: number = DESIGN_WIDTH,
): number {
	return applyOriginalEdgeResistance(offset, pageCount, pageStride);
}

export function resolveTargetPage(
	currentOffset: number,
	velocity: number,
	pageCount: number,
	cancelled = false,
	pageStride: number = DESIGN_WIDTH,
): number {
	return resolveOriginalTargetPage(currentOffset, velocity, pageCount, pageStride, 1, cancelled);
}

export const launcherMachine = setup({
	types: {
		context: {} as LauncherContext,
		events: {} as LauncherEvent,
		input: {} as { pageCount: number; pageStride: number },
	},
	actions: {
		updateIntro: assign(({ event }) => {
			if (event.type !== "INTRO_FRAME") return {};
			return { introElapsedMs: event.elapsedMs };
		}),
		setPageCount: assign(({ context, event }) => {
			if (event.type !== "SET_PAGE_COUNT") return {};
			const pageCount = Math.max(1, event.pageCount);
			const pageIndex = clampPage(event.pageIndex ?? context.pageIndex, pageCount);
			const targetPage = clampPage(context.targetPage, pageCount);
			const pageOffset = -pageIndex * context.pageStride;
			return { pageCount, pageIndex, targetPage, pageOffset, rawPageOffset: pageOffset };
		}),
		beginTracking: assign(({ event }) => {
			if (event.type !== "POINTER_DOWN") return {};
			return {
				pageOffset: event.currentOffset,
				rawPageOffset: event.currentOffset,
				pointerSamples: [{ x: event.x, time: event.time }],
				releaseVelocity: 0,
			};
		}),
		trackPointer: assign(({ context, event }) => {
			if (event.type !== "POINTER_MOVE") return {};
			const motion = advanceOriginalPager(
				context.rawPageOffset,
				context.pointerSamples,
				{ x: event.x, time: event.time },
				event.dragging,
				context.pageCount,
				context.pageStride,
			);
			return {
				pageOffset: motion.pageOffset,
				rawPageOffset: motion.rawOffset,
				pointerSamples: motion.pointerSamples,
				releaseVelocity: motion.velocity,
			};
		}),
		prepareSettle: assign(({ context, event }) => {
			if (event.type !== "POINTER_UP" && event.type !== "POINTER_CANCEL") return {};
			const pointerSamples = appendPagerSample(context.pointerSamples, {
				x: event.x,
				time: event.time,
			});
			const finalVelocity = originalHorizontalVelocity(pointerSamples);
			return {
				targetPage: resolveTargetPage(
					context.pageOffset,
					finalVelocity,
					context.pageCount,
					event.type === "POINTER_CANCEL" || !event.dragging,
					context.pageStride,
				),
				pointerSamples,
				releaseVelocity: finalVelocity,
			};
		}),
		updateSettle: assign(({ event }) => {
			if (event.type !== "SETTLE_FRAME") return {};
			return { pageOffset: event.offset, rawPageOffset: event.offset };
		}),
		finishSettle: assign(({ context }) => ({
			pageIndex: context.targetPage,
			pageOffset: -context.targetPage * context.pageStride,
			rawPageOffset: -context.targetPage * context.pageStride,
		})),
		abortPaging: assign(({ context }) => {
			const pageIndex = clampPage(
				Math.round(-context.pageOffset / context.pageStride),
				context.pageCount,
			);
			return {
				pageIndex,
				targetPage: pageIndex,
				pageOffset: pageIndex === 0 ? 0 : -pageIndex * context.pageStride,
				rawPageOffset: pageIndex === 0 ? 0 : -pageIndex * context.pageStride,
				pointerSamples: [],
			};
		}),
		updateDragPage: assign(({ event }) => {
			if (event.type !== "DRAG_PAGE_FRAME") return {};
			return { pageOffset: event.offset, rawPageOffset: event.offset };
		}),
		finishDragPage: assign(({ context, event }) => {
			if (event.type !== "DRAG_PAGE_DONE") return {};
			const pageIndex = clampPage(event.pageIndex, context.pageCount);
			return {
				pageIndex,
				targetPage: pageIndex,
				pageOffset: -pageIndex * context.pageStride,
				rawPageOffset: -pageIndex * context.pageStride,
			};
		}),
	},
}).createMachine({
	id: "launcher",
	type: "parallel",
	context: ({ input }) => ({
		pageStride: input.pageStride,
		pageCount: input.pageCount,
		pageIndex: 0,
		targetPage: 0,
		pageOffset: 0,
		rawPageOffset: 0,
		pointerSamples: [],
		releaseVelocity: 0,
		introElapsedMs: 0,
	}),
	states: {
		intro: {
			initial: "playing",
			states: {
				playing: {
					on: {
						INTRO_FRAME: { actions: "updateIntro" },
						INTRO_FINISHED: { target: "complete" },
					},
				},
				complete: {},
			},
		},
		pager: {
			initial: "idle",
			on: {
				SET_PAGE_COUNT: { actions: "setPageCount" },
				DRAG_PAGE_FRAME: { actions: "updateDragPage" },
				DRAG_PAGE_DONE: { actions: "finishDragPage" },
			},
			states: {
				idle: {
					on: { POINTER_DOWN: { target: "tracking", actions: "beginTracking" } },
				},
				tracking: {
					on: {
						POINTER_MOVE: { actions: "trackPointer" },
						POINTER_UP: { target: "settling", actions: "prepareSettle" },
						POINTER_CANCEL: { target: "settling", actions: "prepareSettle" },
						POINTER_ABORT: { target: "idle", actions: "abortPaging" },
					},
				},
				settling: {
					on: {
						SETTLE_FRAME: { actions: "updateSettle" },
						SETTLE_DONE: { target: "idle", actions: "finishSettle" },
						POINTER_DOWN: { target: "tracking", actions: "beginTracking" },
						POINTER_ABORT: { target: "idle", actions: "abortPaging" },
					},
				},
			},
		},
	},
});

export function createLauncherActor(pageCount: number, pageStride: number = DESIGN_WIDTH) {
	if (!Number.isFinite(pageStride) || pageStride <= 0) {
		throw new RangeError("Launcher page stride must be finite and positive");
	}
	return createActor(launcherMachine, { input: { pageCount, pageStride } });
}
