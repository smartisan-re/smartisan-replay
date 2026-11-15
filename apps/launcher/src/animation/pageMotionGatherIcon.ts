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

// Source: LauncherSmartisanNew 3.7.5 `PageScrollAnimationGatherIcon`.
const THREE_COLUMN_X_SPACING = 0.6666667;
const THREE_ROW_Y_SPACING = 0.67391306;
const FOUR_COLUMN_X_SPACING = 0.7037037;
const FOUR_ROW_Y_SPACING = 0.72677594;
const THREE_COLUMN_MIN_BRIGHTNESS = 0.6;
const FOUR_COLUMN_MIN_BRIGHTNESS = 0.625;

function javaRound(value: number) {
	return Math.floor(value + 0.5);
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
		throw new RangeError("Gather-icon motion requires one complete launcher grid");
	}
	return { rowCount: rows.length, columnCount: columns.length };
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

function distanceFromPageMidpoint(position: number) {
	return Math.abs(((Math.abs(position) % 1) - 0.5) * 2);
}

function gatherProgress(distanceFromMidpoint: number) {
	// Source: `getPosition()` applies this cosine interpolation after the linear
	// midpoint distance is computed in `updateVisiblePageStatus()`.
	return (1 + Math.cos(Math.PI * (1 - distanceFromMidpoint))) / 2;
}

function gatheredSlot(
	context: Readonly<PageMotionContext>,
	slot: Readonly<PageMotionSlot>,
	rowCount: number,
	columnCount: number,
	spread: number,
) {
	const xSpacing = columnCount === 3 ? THREE_COLUMN_X_SPACING : FOUR_COLUMN_X_SPACING;
	const ySpacing = rowCount === 3 ? THREE_ROW_Y_SPACING : FOUR_ROW_Y_SPACING;
	const minimumBrightness =
		(columnCount === 3 ? THREE_COLUMN_MIN_BRIGHTNESS : FOUR_COLUMN_MIN_BRIGHTNESS) +
		((columnCount === 3 ? 1 - THREE_COLUMN_MIN_BRIGHTNESS : 1 - FOUR_COLUMN_MIN_BRIGHTNESS) *
			slot.slotIndex) /
			(context.slots.length - 1);
	const compact = {
		x:
			context.surface.center.x + (slot.column - (columnCount - 1) / 2) * slot.size.width * xSpacing,
		// SMEngine uses positive Y upward; Pixi's design coordinates use positive Y downward.
		y: context.surface.center.y + (slot.row - (rowCount - 1) / 2) * slot.size.height * ySpacing,
		z: slot.slotIndex - (context.slots.length - 1),
	};
	return {
		position: {
			x: compact.x + (slot.center.x - compact.x) * spread,
			y: compact.y + (slot.center.y - compact.y) * spread,
			z: compact.z * (1 - spread),
		},
		colorMultiplier: 1 - (1 - minimumBrightness) * (1 - spread),
	};
}

class GatherIconEffectRun implements PageMotionEffectRun {
	private pivotPage: number;

	constructor(
		initial: Readonly<PageMotionEffectRunSample>,
		previous?: Readonly<PageMotionEffectState>,
	) {
		const position = pagePosition(initial.pageOffset, initial.pageStride);
		// Source: interrupting the base settle keeps mCurrentPageIndex; a fresh
		// interaction initializes it with Math.round(mScrollProcress).
		this.pivotPage =
			previous?.effectId === "gather-icon" ? previous.pivotPage : javaRound(position);
	}

	sample(input: Readonly<PageMotionEffectRunSample>): Readonly<PageMotionEffectState> {
		const position = pagePosition(input.pageOffset, input.pageStride);
		// Source: base `updateVisiblePage(false)` advances the pivot only after one
		// complete page, then rounds the current scroll progress.
		if (Math.abs(position - this.pivotPage) >= 1) this.pivotPage = javaRound(position);
		return { effectId: "gather-icon", pivotPage: this.pivotPage };
	}
}

/** Original retired value 5: actual Cells gather toward the page center at half-scroll. */
export const gatherIconMotionStrategy: PageMotionStrategy = {
	definition: PAGE_EFFECT_CATALOG[5],
	depthFeedback: "none",
	// Web adaptation: the retired effect switches to cropped Cell surfaces and
	// theme outer-shadow Sprites. Preparing both stable pools avoids allocating
	// them on the first tracking frame; no recovered visual parameter changes.
	prewarmRequirements: {
		pageProjection: "affine",
		slotProjection: "projective",
		slotOuterShadow: true,
	},
	// Source: the class does not override base mEndScrollAnimTime=0.3f.
	settleDurationMs: 300,
	createEffectRun(initial, previous) {
		return new GatherIconEffectRun(initial, previous);
	},
	sample(context) {
		const state = context.effectState;
		if (context.timeline.phase === "idle" || state?.effectId !== "gather-icon") {
			return {
				...defaultPageMotionStrategy.sample({ ...context, horizontalSinkDepth: 0 }),
				effectId: "gather-icon",
			};
		}
		if (context.slots.length < 2) {
			throw new RangeError("Gather-icon motion requires at least two physical slots");
		}
		const { rowCount, columnCount } = gridShape(context.slots);
		const position = pagePosition(context.pageOffset, context.pageStride);
		const progress = position - state.pivotPage;
		const midpointDistance = distanceFromPageMidpoint(position);
		const spread = gatherProgress(midpointDistance);
		const shadowAlpha = 1 - midpointDistance;
		const pages = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			hiddenPage(context, pageIndex),
		);
		const slots = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			context.slots.map((slot) => hiddenSlot(context, pageIndex, slot)),
		).flat();
		const slotFrameIndex = new Map(
			slots.map((slot, index) => [`${slot.pageIndex}:${slot.slotIndex}`, index] as const),
		);
		const visiblePages =
			progress > 0
				? [state.pivotPage, state.pivotPage + 1]
				: [state.pivotPage - 1, state.pivotPage];

		for (const pageIndex of visiblePages) {
			if (pageIndex < 0 || pageIndex >= context.pageCount) continue;
			const pageX = (pageIndex - state.pivotPage - progress) * context.pageStride;
			for (const slot of context.slots) {
				const gathered = gatheredSlot(context, slot, rowCount, columnCount, spread);
				slots[slotFrameIndex.get(`${pageIndex}:${slot.slotIndex}`)!] = {
					pageIndex,
					source: "desktop-page",
					slotIndex: slot.slotIndex,
					pose: createSpatialNode({
						x: gathered.position.x + pageX,
						y: gathered.position.y,
						z: gathered.position.z,
					}),
					visible: true,
					alpha: 1,
					renderOrder: pageIndex * context.slots.length + slot.slotIndex,
					colorMultiplier: gathered.colorMultiplier,
					outerShadow: { alpha: shadowAlpha },
				};
			}
		}

		return {
			effectId: "gather-icon",
			camera: { ...context.camera, center: { ...context.surface.center } },
			requirements: {
				pageProjection: "affine",
				slotProjection: "projective",
				slotOuterShadow: true,
			},
			pages,
			slots,
			slotBodies: [],
			auxiliaries: [
				{ kind: "background-tone", multiplier: context.appearance.gatherIconBackgroundTone },
				{ kind: "page-edge-shadows", alpha: 1 },
			],
		};
	},
};
