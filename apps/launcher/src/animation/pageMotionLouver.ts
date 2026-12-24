import { createSpatialNode } from "../layout/spatial";
import { PAGE_EFFECT_CATALOG } from "./pageEffectCatalog";
import type {
	PageMotionContext,
	PageMotionPageFrame,
	PageMotionPageSource,
	PageMotionSlot,
	PageMotionSlotFrame,
	PageMotionStrategy,
	PageMotionSurfaceLighting,
} from "./pageMotion";
import { defaultPageMotionStrategy } from "./pageMotionDefault";

// Source: LauncherSmartisanNew `PageScrollAnimationLouver` (`x/v/f.java`)
// rotates the previous/current/next faces by a complete 120-degree prism step.
const PRISM_FACE_ANGLE = (Math.PI * 2) / 3;
const PRISM_RADIUS_FACTOR = Math.tan(Math.PI / 6) / 2;
// Source: `PageScrollAnimationLouver.n()` calls LauncherRoot
// `a(0, 0, -1)` before rotated Cell surfaces are drawn through
// `TextureBatchWithDirLightMaterial`.
const ORIGINAL_SURFACE_LIGHTING = {
	kind: "original-directional",
	lightDirection: { x: 0, y: 0, z: -1 },
} as const satisfies PageMotionSurfaceLighting;

function javaRound(value: number) {
	return Math.floor(value + 0.5);
}

function backOut(progress: number, overshoot: number) {
	// Source: inner class `PageScrollAnimationLouver.c`, compiled as Back.OUT.
	const shifted = progress - 1;
	return shifted * shifted * ((overshoot + 1) * shifted + overshoot) + 1;
}

function pagePosition(offset: number, pageStride: number) {
	return -offset / pageStride;
}

function columnsFor(context: Readonly<PageMotionContext>) {
	const slotIndices = new Set(context.slots.map(({ slotIndex }) => slotIndex));
	if (slotIndices.size !== context.slots.length) {
		throw new RangeError("Louver motion requires unique physical slot indices");
	}
	const columns = [...new Set(context.slots.map(({ column }) => column))].sort((a, b) => a - b);
	if (
		(columns.length !== 3 && columns.length !== 4) ||
		columns.some((column, index) => column !== index)
	) {
		throw new RangeError("Louver motion requires one complete 3- or 4-column launcher grid");
	}
	return columns;
}

function settlePositions(context: Readonly<PageMotionContext>, columns: readonly number[]) {
	const { timeline } = context;
	if (timeline.phase !== "settling" && timeline.phase !== "programmatic") {
		const position = pagePosition(context.pageOffset, context.pageStride);
		return {
			pivotPage: javaRound(position),
			columnPositions: columns.map(() => position),
		};
	}
	if (
		timeline.progress === undefined ||
		timeline.fromOffset === undefined ||
		timeline.toOffset === undefined
	) {
		throw new RangeError("Louver settle motion requires a complete raw timeline");
	}
	const progress = Math.min(1, Math.max(0, timeline.progress));
	const from = pagePosition(timeline.fromOffset, context.pageStride);
	const to = pagePosition(timeline.toOffset, context.pageStride);
	// Source: property 1 in `f.a(float,float)` uses Linear.INOUT and updates the
	// shared pivot before properties 2..5 sample their per-column Back.OUT tracks.
	const pivotPage = javaRound(from + (to - from) * progress);
	const overshoots = to > from ? [3, 2, 1, 0] : columns.length === 3 ? [1, 2, 3] : [0, 1, 2, 3];
	return {
		pivotPage,
		columnPositions: columns.map(
			(_, index) => from + (to - from) * backOut(progress, overshoots[index]!),
		),
	};
}

function hiddenPage(context: Readonly<PageMotionContext>, pageIndex: number): PageMotionPageFrame {
	return {
		pageIndex,
		source: "desktop-page",
		pose: createSpatialNode({
			x: context.surface.center.x,
			y: context.surface.center.y,
			z: 0,
		}),
		visible: false,
		alpha: 1,
		renderOrder: pageIndex,
	};
}

function hiddenSlot(
	context: Readonly<PageMotionContext>,
	pageIndex: number,
	source: PageMotionPageSource,
	slot: Readonly<PageMotionSlot>,
): PageMotionSlotFrame {
	return {
		pageIndex,
		source,
		slotIndex: slot.slotIndex,
		pose: createSpatialNode({ ...slot.center, z: 0 }),
		visible: false,
		alpha: 1,
		renderOrder: pageIndex * context.slots.length + slot.slotIndex,
	};
}

function facePose(slot: Readonly<PageMotionSlot>, angle: number) {
	const radius = slot.size.width * PRISM_RADIUS_FACTOR;
	const pose = createSpatialNode({
		x: slot.center.x + Math.sin(angle) * radius,
		y: slot.center.y,
		z: Math.cos(angle) * radius - radius,
	});
	pose.rotation.y = angle;
	return pose;
}

/** Original value 4: phone-horizontal `PageScrollAnimationLouver.B()/c(int,float)`. */
export const louverMotionStrategy: PageMotionStrategy = {
	definition: PAGE_EFFECT_CATALOG[4],
	depthFeedback: "none",
	settleDurationMs: defaultPageMotionStrategy.settleDurationMs,
	sample(context) {
		if (context.timeline.phase === "idle") {
			return {
				...defaultPageMotionStrategy.sample({ ...context, horizontalSinkDepth: 0 }),
				effectId: "louver",
			};
		}

		const columns = columnsFor(context);
		const { pivotPage, columnPositions } = settlePositions(context, columns);
		const pages = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			hiddenPage(context, pageIndex),
		);
		const slots = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			context.slots.map((slot) => hiddenSlot(context, pageIndex, "desktop-page", slot)),
		).flat();
		const slotOrder = new Map(context.slots.map((slot, index) => [slot.slotIndex, index]));
		const desktopSlotIndex = new Map(
			slots.map((slot, index) => [`${slot.pageIndex}:${slot.slotIndex}`, index] as const),
		);
		const boundarySlots = new Map<number, PageMotionSlotFrame[]>();
		const ensureBoundarySlots = (pageIndex: number) => {
			let frames = boundarySlots.get(pageIndex);
			if (!frames) {
				frames = context.slots.map((slot) =>
					hiddenSlot(context, pageIndex, "boundary-empty", slot),
				);
				boundarySlots.set(pageIndex, frames);
			}
			return frames;
		};
		const putFace = (pageIndex: number, column: number, angle: number) => {
			if (pageIndex < -1 || pageIndex > context.pageCount) return;
			const source: PageMotionPageSource =
				pageIndex === -1 || pageIndex === context.pageCount ? "boundary-empty" : "desktop-page";
			for (const slot of context.slots) {
				if (slot.column !== column) continue;
				const pose = facePose(slot, angle);
				const frame: PageMotionSlotFrame = {
					pageIndex,
					source,
					slotIndex: slot.slotIndex,
					pose,
					visible: true,
					alpha: 1,
					renderOrder: Math.round(pose.position.z * 1000) + pageIndex,
					surfaceLighting: ORIGINAL_SURFACE_LIGHTING,
				};
				if (source === "boundary-empty") {
					const frames = ensureBoundarySlots(pageIndex);
					frames[slotOrder.get(slot.slotIndex)!] = frame;
				} else {
					slots[desktopSlotIndex.get(`${pageIndex}:${slot.slotIndex}`)!] = frame;
				}
			}
		};
		const columnAngles: Array<{ column: number; angle: number }> = [];
		for (const [index, column] of columns.entries()) {
			const phase = columnPositions[index]! - pivotPage;
			const currentAngle = -phase * PRISM_FACE_ANGLE;
			putFace(pivotPage - 1, column, -(phase + 1) * PRISM_FACE_ANGLE);
			putFace(pivotPage, column, currentAngle);
			putFace(pivotPage + 1, column, (1 - phase) * PRISM_FACE_ANGLE);
			columnAngles.push({ column, angle: currentAngle });
		}

		return {
			effectId: "louver",
			camera: { ...context.camera, center: { ...context.surface.center } },
			requirements: {
				pageProjection: "affine",
				slotProjection: "projective",
				// Source: original prism faces share render queue 1 and depth-test
				// against z=0 Launcher chrome, while their near vertices cross z=0.
				pageOverflow: "over-chrome",
			},
			pages,
			slots: [
				...slots,
				...(boundarySlots.get(-1) ?? []),
				...(boundarySlots.get(context.pageCount) ?? []),
			],
			slotBodies: [],
			surfaceShadow: { kind: "louver-columns", columnAngles },
			auxiliaries: [
				{ kind: "background-tone", multiplier: context.appearance.louverBackgroundTone },
				// Source: `PageScrollAnimationLouver.u()` enables both original edge
				// shadow sprites at full material color for the active effect.
				{ kind: "page-edge-shadows", alpha: 1 },
			],
		};
	},
};
