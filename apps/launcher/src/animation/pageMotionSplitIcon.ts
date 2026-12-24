import { createSpatialNode } from "../layout/spatial";
import { PAGE_EFFECT_CATALOG } from "./pageEffectCatalog";
import type {
	PageMotionContext,
	PageMotionEffectRun,
	PageMotionEffectRunSample,
	PageMotionEffectState,
	PageMotionPageFrame,
	PageMotionSlot,
	PageMotionSlotFrame,
	PageMotionStrategy,
} from "./pageMotion";
import { defaultPageMotionStrategy } from "./pageMotionDefault";

// Source: LauncherSmartisanNew 3.7.5 `PageScrollAnimationSplitIcon`.
const MAX_SPLIT_PAGE_X = 500;
const MAX_SPLIT_CELL_X = 80;
const MAX_SPLIT_CROSS_X = 200;
const SPLIT_RESPONSE_TIME = 5000;

function javaRound(value: number) {
	return Math.floor(value + 0.5);
}

function clamp(value: number, minimum: number, maximum: number) {
	return Math.min(maximum, Math.max(minimum, value));
}

function cubicOut(progress: number) {
	return 1 - (1 - progress) ** 3;
}

function pagePosition(pageOffset: number, pageStride: number) {
	return -pageOffset / pageStride;
}

function gridShape(slots: readonly PageMotionSlot[]) {
	const rows = [...new Set(slots.map(({ row }) => row))].sort((a, b) => a - b);
	const columns = [...new Set(slots.map(({ column }) => column))].sort((a, b) => a - b);
	const positions = new Set(slots.map(({ row, column }) => `${row}:${column}`));
	const slotIndices = new Set(slots.map(({ slotIndex }) => slotIndex));
	if (
		positions.size !== slots.length ||
		slotIndices.size !== slots.length ||
		rows.some((row, index) => row !== index) ||
		columns.some((column, index) => column !== index) ||
		rows.length * columns.length !== slots.length ||
		(rows.length !== 3 && rows.length !== 4 && rows.length !== 5) ||
		(columns.length !== 3 && columns.length !== 4)
	) {
		throw new RangeError("Split-icon motion requires one complete launcher grid");
	}
	return { rowCount: rows.length, columnCount: columns.length };
}

function touchRow(context: Readonly<PageMotionContext>, rowCount: number, touchOriginY: number) {
	const rowCenters = Array.from({ length: rowCount }, (_, row) => {
		const slot = context.slots.find((candidate) => candidate.row === row);
		if (!slot) throw new RangeError(`Split-icon motion is missing row ${row}`);
		return { row, y: slot.center.y };
	});
	const surfaceY = context.surface.center.y;
	return rowCenters.reduce((best, candidate) => {
		const distance = Math.abs(candidate.y - touchOriginY);
		const bestDistance = Math.abs(best.y - touchOriginY);
		if (distance < bestDistance) return candidate;
		if (distance > bestDistance) return best;
		// Source: the original 3/4-row threshold branches resolve exact ties
		// toward the grid center; the even-grid center tie selects the lower row.
		const centerDistance = Math.abs(candidate.y - surfaceY);
		const bestCenterDistance = Math.abs(best.y - surfaceY);
		return centerDistance < bestCenterDistance ||
			(centerDistance === bestCenterDistance && candidate.row > best.row)
			? candidate
			: best;
	}).row;
}

function localSplitX(
	slot: Readonly<PageMotionSlot>,
	touchedRow: number,
	rowCount: number,
	columnCount: number,
	splitX: number,
) {
	// Source: 3 rows use 200px per crossed row and 4 rows use 400/3.
	// Both are `400 / (rows - 1)`; 20-cell mode extends that recovered
	// physical-span rule to five rows because it did not exist in this ROM.
	const rowOffset =
		(Math.abs(slot.row - touchedRow) * MAX_SPLIT_CROSS_X * 2 * splitX) / (rowCount - 1);
	if (columnCount === 3) {
		// Source: `updateCellLocation9()` keeps the trailing column fixed and
		// offsets the other two by 80/160px, with the fixed edge reversing by direction.
		const distance = splitX > 0 ? columnCount - 1 - slot.column : slot.column;
		return rowOffset - distance * MAX_SPLIT_CELL_X * splitX;
	}
	// Source: `updateCellLocation16()` spans 160px across four columns and
	// reverses which edge remains fixed for negative movement.
	const distance = splitX > 0 ? slot.column : columnCount - 1 - slot.column;
	return rowOffset + (distance * MAX_SPLIT_CELL_X * 2 * splitX) / (columnCount - 1);
}

function hiddenPage(context: Readonly<PageMotionContext>, pageIndex: number): PageMotionPageFrame {
	return {
		pageIndex,
		source: "desktop-page",
		pose: createSpatialNode({ ...context.surface.center, z: 0 }),
		visible: false,
		alpha: 1,
		renderOrder: pageIndex,
	};
}

function hiddenSlot(
	context: Readonly<PageMotionContext>,
	pageIndex: number,
	slot: Readonly<PageMotionSlot>,
): PageMotionSlotFrame {
	return {
		pageIndex,
		source: "desktop-page",
		slotIndex: slot.slotIndex,
		pose: createSpatialNode({ ...slot.center, z: 0 }),
		visible: false,
		alpha: 1,
		renderOrder: pageIndex * context.slots.length + slot.slotIndex,
	};
}

class SplitIconEffectRun implements PageMotionEffectRun {
	private readonly startPagePosition: number;
	private readonly pointDownTime: number;
	private previousChangeProgress = 0;
	private pivotPage: number;
	private readonly touchOriginY: number;
	private splitX: number;
	private pageSpanSplitX: number;
	private settleStartSplitX: number | undefined;

	constructor(
		initial: Readonly<PageMotionEffectRunSample>,
		previous?: Readonly<PageMotionEffectState>,
	) {
		this.startPagePosition = pagePosition(initial.pageOffset, initial.pageStride);
		this.pointDownTime = initial.timeMs;
		// Source: interrupting an active base animation takes the
		// `mScrollProcress != -1000` branch of `startScroll()`, which preserves
		// mCurrentPageIndex.
		this.pivotPage =
			previous?.effectId === "split-icon" ? previous.pivotPage : javaRound(this.startPagePosition);
		// Source: PageScrollAnimation.startScroll() skips onStartScroll() while
		// interrupting its active settle timeline, so mTouchRow remains unchanged.
		this.touchOriginY =
			previous?.effectId === "split-icon" ? previous.touchOriginY : initial.gestureOrigin.y;
		this.splitX = previous?.effectId === "split-icon" ? previous.splitX : 0;
		this.pageSpanSplitX = this.splitX;
	}

	sample(input: Readonly<PageMotionEffectRunSample>): Readonly<PageMotionEffectState> {
		const position = pagePosition(input.pageOffset, input.pageStride);
		// Source: base `updateVisiblePage(false)` changes its pivot only after
		// progress is at least one complete page away, then uses `Math.round`.
		if (Math.abs(position - this.pivotPage) >= 1) this.pivotPage = javaRound(position);

		if (input.timeline.phase === "tracking") {
			this.settleStartSplitX = undefined;
			// Source: updatePageTranslate9/16 computes pageSpan before its onTouch
			// branch mutates mPreSplitX; Cells consume the new value in this frame.
			this.pageSpanSplitX = this.splitX;
			const changeProgress = position - this.startPagePosition;
			const deltaProgress = changeProgress - this.previousChangeProgress;
			if (deltaProgress !== 0) {
				// Source: `dTime / dProgress / 5000`, clamped at one and cubed.
				const deltaTime = Math.max(0, input.timeMs - this.pointDownTime);
				const response = Math.min(1, Math.abs(deltaTime / deltaProgress) / SPLIT_RESPONSE_TIME);
				this.splitX = clamp(this.splitX + deltaProgress * response ** 3, -1, 1);
				this.previousChangeProgress = changeProgress;
			}
		} else if (input.timeline.phase === "settling" || input.timeline.phase === "programmatic") {
			if (input.timeline.progress === undefined) {
				throw new RangeError("Split-icon release motion requires raw timeline progress");
			}
			if (this.settleStartSplitX === undefined) {
				if (input.timeline.phase === "programmatic" && this.splitX === 0) {
					if (input.timeline.fromOffset === undefined || input.timeline.toOffset === undefined) {
						throw new RangeError("Split-icon programmatic motion requires complete page offsets");
					}
					// Web accessibility adaptation: a keyboard page command has no pointer
					// history from which the retired original can accumulate mPreSplitX.
					// Normalize the exact requested page displacement into that original
					// [-1, 1] unit, then reuse its recovered 500ms Cubic.Out release.
					this.splitX = clamp(
						(input.timeline.fromOffset - input.timeline.toOffset) / input.pageStride,
						-1,
						1,
					);
				}
				this.settleStartSplitX = this.splitX;
			}
			this.splitX = this.settleStartSplitX * (1 - cubicOut(clamp(input.timeline.progress, 0, 1)));
			// Source: onAnimationChanged() assigns both tween outputs before calling
			// updatePageTranslate(false), so settle uses one shared split value.
			this.pageSpanSplitX = this.splitX;
		} else if (input.timeline.phase === "idle") {
			this.splitX = 0;
			this.pageSpanSplitX = 0;
		}

		return {
			effectId: "split-icon",
			pivotPage: this.pivotPage,
			touchOriginY: this.touchOriginY,
			splitX: this.splitX,
			pageSpanSplitX: this.pageSpanSplitX,
		};
	}
}

/** Original retired value 2: path-dependent rows of Cells split horizontally. */
export const splitIconMotionStrategy: PageMotionStrategy = {
	definition: PAGE_EFFECT_CATALOG[2],
	depthFeedback: "none",
	// Web adaptation: this retired effect changes from the live affine tree to
	// every cropped Cell surface on its first tracking frame. Preparing that
	// stable backend when the effect/page set changes avoids a gesture-time GPU
	// allocation spike without changing any recovered motion parameter.
	prewarmRequirements: { pageProjection: "affine", slotProjection: "projective" },
	// Source: `playEndScrollAnimation()` overrides the base duration with 0.5s.
	settleDurationMs: 500,
	createEffectRun(initial, previous) {
		return new SplitIconEffectRun(initial, previous);
	},
	sample(context) {
		const state = context.effectState;
		if (context.timeline.phase === "idle" || state?.effectId !== "split-icon") {
			return {
				...defaultPageMotionStrategy.sample({ ...context, horizontalSinkDepth: 0 }),
				effectId: "split-icon",
			};
		}
		if (context.slots.length === 0) {
			throw new RangeError("Split-icon motion requires physical slots");
		}
		const { rowCount, columnCount } = gridShape(context.slots);
		const touchedRow = touchRow(context, rowCount, state.touchOriginY);
		const position = pagePosition(context.pageOffset, context.pageStride);
		const progress = position - state.pivotPage;
		const pageSpan = context.pageStride + Math.abs(state.pageSpanSplitX) * MAX_SPLIT_PAGE_X;
		const pages = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			hiddenPage(context, pageIndex),
		);
		const slots = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			context.slots.map((slot) => hiddenSlot(context, pageIndex, slot)),
		).flat();
		const slotFrameIndex = new Map(
			slots.map((slot, index) => [`${slot.pageIndex}:${slot.slotIndex}`, index] as const),
		);

		for (let pageIndex = state.pivotPage - 1; pageIndex <= state.pivotPage + 1; pageIndex++) {
			if (pageIndex < 0 || pageIndex >= context.pageCount) continue;
			const pageX = (pageIndex - state.pivotPage - progress) * pageSpan;
			for (const slot of context.slots) {
				const pose = createSpatialNode({
					x:
						slot.center.x +
						pageX +
						localSplitX(slot, touchedRow, rowCount, columnCount, state.splitX),
					y: slot.center.y,
					z: 0,
				});
				slots[slotFrameIndex.get(`${pageIndex}:${slot.slotIndex}`)!] = {
					pageIndex,
					source: "desktop-page",
					slotIndex: slot.slotIndex,
					pose,
					visible: true,
					alpha: 1,
					renderOrder: pageIndex * context.slots.length + slot.slotIndex,
				};
			}
		}

		return {
			effectId: "split-icon",
			camera: { ...context.camera, center: { ...context.surface.center } },
			requirements: { pageProjection: "affine", slotProjection: "projective" },
			pages,
			slots,
			slotBodies: [],
			auxiliaries: [
				{ kind: "background-tone", multiplier: context.appearance.splitIconBackgroundTone },
				{ kind: "page-edge-shadows", alpha: 1 },
			],
		};
	},
};
