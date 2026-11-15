import { createSpatialNode, projectivePainterOrderAtZ, rotateVector } from "../layout/spatial";
import { PAGE_EFFECT_CATALOG } from "./pageEffectCatalog";
import type {
	PageMotionContext,
	PageMotionPageFrame,
	PageMotionPageSource,
	PageMotionSlot,
	PageMotionSlotBodyFrame,
	PageMotionSlotFrame,
	PageMotionStrategy,
	PageMotionSurfaceLighting,
} from "./pageMotion";
import { defaultPageMotionStrategy } from "./pageMotionDefault";

// Source: LauncherSmartisanNew 3.7.5 `PageScrollAnimationRotateIcon`.
const HALF_BODY_DEPTH = 15;
const BODY_DEPTH = HALF_BODY_DEPTH * 2;
const ROTATION_PROGRESS_SPAN = 0.75;
const WAVE_DELAY_SPAN = 0.25;
const SHADOW_SAMPLE_COUNT = 90;
const BODY_VISIBILITY_EPSILON = 0.01;
// Stable draw-order tie range only. Actual Cell-to-Cell and plane-to-side
// occlusion is resolved from per-vertex clip depth by the renderer.
const OCCLUSION_SLOT_STRIDE = 2;
const ORIGINAL_SURFACE_LIGHTING = {
	kind: "original-directional",
	lightDirection: { x: 0, y: 0, z: -1 },
} as const satisfies PageMotionSurfaceLighting;

function javaRound(value: number) {
	return Math.floor(value + 0.5);
}

function clamp(value: number, minimum: number, maximum: number) {
	return Math.min(maximum, Math.max(minimum, value));
}

function gridShape(slots: readonly PageMotionSlot[]) {
	const rows = [...new Set(slots.map(({ row }) => row))].sort((a, b) => a - b);
	const columns = [...new Set(slots.map(({ column }) => column))].sort((a, b) => a - b);
	const slotIndices = new Set(slots.map(({ slotIndex }) => slotIndex));
	if (
		slotIndices.size !== slots.length ||
		rows.some((row, index) => row !== index) ||
		columns.some((column, index) => column !== index) ||
		rows.length * columns.length !== slots.length ||
		(rows.length !== 3 && rows.length !== 4 && rows.length !== 5) ||
		(columns.length !== 3 && columns.length !== 4)
	) {
		throw new RangeError("Rotate-icon motion requires one complete launcher grid");
	}
	const positions = new Set(slots.map(({ row, column }) => `${row}:${column}`));
	if (positions.size !== slots.length) {
		throw new RangeError("Rotate-icon motion requires unique physical grid positions");
	}
	return { rows, columns, maxDistance: rows.length + columns.length - 2 };
}

function touchSlot(context: Readonly<PageMotionContext>) {
	const surfaceCenter = context.surface.center;
	return context.slots.reduce((best, slot) => {
		const distance = Math.hypot(
			slot.center.x - context.gestureOrigin.x,
			slot.center.y - context.gestureOrigin.y,
		);
		const bestDistance = Math.hypot(
			best.center.x - context.gestureOrigin.x,
			best.center.y - context.gestureOrigin.y,
		);
		if (distance < bestDistance) return slot;
		if (distance > bestDistance) return best;
		// Exact half-cell ties in the original branch resolve toward the grid
		// center; the even-grid center tie then resolves to the larger axis.
		const centerDistance = Math.hypot(
			slot.center.x - surfaceCenter.x,
			slot.center.y - surfaceCenter.y,
		);
		const bestCenterDistance = Math.hypot(
			best.center.x - surfaceCenter.x,
			best.center.y - surfaceCenter.y,
		);
		return centerDistance < bestCenterDistance ||
			(centerDistance === bestCenterDistance && slot.slotIndex > best.slotIndex)
			? slot
			: best;
	});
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

function isFrontFacing(
	pose: Readonly<PageMotionSlotFrame["pose"]>,
	cameraCenter: Readonly<{ x: number; y: number }>,
	cameraZ: number,
) {
	const normal = rotateVector({ x: 0, y: 0, z: 1 }, pose.rotation);
	return (
		normal.x * (cameraCenter.x - pose.position.x) +
			normal.y * (cameraCenter.y - pose.position.y) +
			normal.z * (cameraZ - pose.position.z) >
		0
	);
}

function visibleSlot(
	context: Readonly<PageMotionContext>,
	pageIndex: number,
	source: PageMotionPageSource,
	slot: Readonly<PageMotionSlot>,
	rotationY: number,
	xOffset: number,
	z: number,
): PageMotionSlotFrame {
	const pose = createSpatialNode({ x: slot.center.x + xOffset, y: slot.center.y, z });
	pose.rotation.y = rotationY;
	const frame: PageMotionSlotFrame = {
		pageIndex,
		source,
		slotIndex: slot.slotIndex,
		pose,
		visible: true,
		alpha: 1,
		renderOrder: projectivePainterOrderAtZ(z, slot.slotIndex * OCCLUSION_SLOT_STRIDE + 1),
		surfaceLighting: ORIGINAL_SURFACE_LIGHTING,
	};
	frame.visible = isFrontFacing(frame.pose, context.surface.center, context.camera.z);
	return frame;
}

function shadowSampleIndex(angle: number, forward: boolean) {
	const sampled = javaRound(((forward ? Math.PI - angle : -angle) * SHADOW_SAMPLE_COUNT) / Math.PI);
	return sampled >= SHADOW_SAMPLE_COUNT ? 0 : sampled;
}

/** Original retired value 1: a touch-origin wave of 30px-deep Cell flips. */
export const rotateIconMotionStrategy: PageMotionStrategy = {
	definition: PAGE_EFFECT_CATALOG[1],
	depthFeedback: "none",
	// Source: `PageScrollAnimationRotateIcon()` calls `setEndScrollAnimTime(0.4f)`.
	settleDurationMs: 400,
	sample(context) {
		if (context.timeline.phase === "idle") {
			return {
				...defaultPageMotionStrategy.sample({ ...context, horizontalSinkDepth: 0 }),
				effectId: "rotate-icon",
			};
		}
		if (context.slots.length === 0) {
			throw new RangeError("Rotate-icon motion requires physical slots");
		}
		const { maxDistance } = gridShape(context.slots);
		const origin = touchSlot(context);
		const pagePosition = -context.pageOffset / context.pageStride;
		const phase = pagePosition - context.anchorPageIndex;
		const forward = phase > 0;
		const adjacentPage = context.anchorPageIndex + (forward ? 1 : -1);
		const adjacentSource: PageMotionPageSource =
			adjacentPage === -1 || adjacentPage === context.pageCount ? "boundary-empty" : "desktop-page";
		const pages = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			hiddenPage(context, pageIndex),
		);
		const slots = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			context.slots.map((slot) => hiddenSlot(context, pageIndex, "desktop-page", slot)),
		).flat();
		const desktopIndex = new Map(
			slots.map((slot, index) => [`${slot.pageIndex}:${slot.slotIndex}`, index] as const),
		);
		const boundarySlots =
			adjacentSource === "boundary-empty"
				? context.slots.map((slot) => hiddenSlot(context, adjacentPage, adjacentSource, slot))
				: undefined;
		const boundaryIndex = new Map(
			boundarySlots?.map((slot, index) => [slot.slotIndex, index] as const) ?? [],
		);
		const slotBodies: PageMotionSlotBodyFrame[] = [];
		const putSlot = (frame: PageMotionSlotFrame) => {
			if (frame.source === "boundary-empty") {
				boundarySlots![boundaryIndex.get(frame.slotIndex)!] = frame;
			} else {
				slots[desktopIndex.get(`${frame.pageIndex}:${frame.slotIndex}`)!] = frame;
			}
		};

		for (const slot of context.slots) {
			const distance = Math.abs(slot.row - origin.row) + Math.abs(slot.column - origin.column);
			// Source: 3×3 divides `distance*0.25` by 4 and 4×4 by 6. Both
			// divisors are the grid's maximum Manhattan distance; 12/20-cell
			// modes extend that recovered rule to 5/7 rather than inventing a
			// second timing model absent from the retired implementation.
			const delay = (distance * WAVE_DELAY_SPAN) / maxDistance;
			const angle = forward
				? clamp(((phase - delay) * Math.PI) / ROTATION_PROGRESS_SPAN, 0, Math.PI)
				: clamp(((phase + delay) * Math.PI) / ROTATION_PROGRESS_SPAN, -Math.PI, 0);
			const sin = Math.sin(angle);
			const cos = Math.cos(angle);
			const currentFrame = visibleSlot(
				context,
				context.anchorPageIndex,
				"desktop-page",
				slot,
				-angle,
				-HALF_BODY_DEPTH * sin,
				HALF_BODY_DEPTH * cos - HALF_BODY_DEPTH,
			);
			putSlot(currentFrame);
			let adjacentFrame: PageMotionSlotFrame | undefined;
			if (adjacentPage >= -1 && adjacentPage <= context.pageCount) {
				adjacentFrame = visibleSlot(
					context,
					adjacentPage,
					adjacentSource,
					slot,
					Math.PI - angle,
					HALF_BODY_DEPTH * sin,
					-HALF_BODY_DEPTH * cos - HALF_BODY_DEPTH,
				);
				putSlot(adjacentFrame);
			}
			const sampleIndex = shadowSampleIndex(angle, forward);
			const bodyPose = createSpatialNode({ ...slot.center, z: -HALF_BODY_DEPTH });
			bodyPose.rotation.y = angle === 0 ? 0 : -angle;
			slotBodies.push({
				kind: "rotate-icon-cuboid",
				slotIndex: slot.slotIndex,
				pose: bodyPose,
				size: { ...slot.size, depth: BODY_DEPTH },
				visible:
					Math.abs(angle) > BODY_VISIBILITY_EPSILON &&
					Math.abs(Math.abs(angle) - Math.PI) > BODY_VISIBILITY_EPSILON,
				alpha: 1,
				// Submission order remains deterministic, but cannot express one
				// cuboid's near and far edges. The projective renderer therefore uses
				// the original shared depth test for correctness.
				renderOrder: projectivePainterOrderAtZ(
					bodyPose.position.z,
					slot.slotIndex * OCCLUSION_SLOT_STRIDE,
				),
				shadow: {
					sampleIndex,
					alpha: 0.5 * (Math.abs(sampleIndex - 45) / 45) + 0.5,
				},
			});
		}

		return {
			effectId: "rotate-icon",
			camera: { ...context.camera, center: { ...context.surface.center } },
			requirements: {
				pageProjection: "affine",
				slotProjection: "projective",
				// Source: original front/back planes and four-side bodies share
				// render queue 1 with Launcher chrome; only the silhouette remains
				// behind it at world Z `-cellWidth`.
				pageOverflow: "over-chrome",
			},
			pages,
			slots: [...slots, ...(boundarySlots ?? [])],
			slotBodies,
			auxiliaries: [
				{ kind: "background-tone", multiplier: context.appearance.rotateIconBackgroundTone },
				{ kind: "page-edge-shadows", alpha: 1 },
			],
		};
	},
};
