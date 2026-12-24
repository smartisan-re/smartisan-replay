import { describe, expect, it } from "vitest";
import { cellCenter, createDesktopLayout, PAGE_SURFACE_BOUNDS } from "../layout/design";
import { projectPlane, projectPoint } from "../layout/spatial";
import { PAGE_EFFECT_CATALOG } from "./pageEffectCatalog";
import type { PageMotionEffectState } from "./pageMotion";
import { defaultPageMotionStrategy } from "./pageMotionDefault";
import { gatherIconMotionStrategy } from "./pageMotionGatherIcon";
import { louverMotionStrategy } from "./pageMotionLouver";
import { createPageMotionRegistry, pageMotionRegistry } from "./pageMotionRegistry";
import { rotateIconMotionStrategy } from "./pageMotionRotateIcon";
import { rotatePageMotionStrategy } from "./pageMotionRotatePage";
import { splitIconMotionStrategy } from "./pageMotionSplitIcon";
import { switchCardMotionStrategy } from "./pageMotionSwitchCard";

const context = {
	camera: createDesktopLayout(12).camera,
	pageCount: 3,
	anchorPageIndex: 0,
	pageOffset: -540,
	pageStride: 1080,
	gestureOrigin: { x: 540, y: 1170 },
	surface: {
		center: {
			x: PAGE_SURFACE_BOUNDS.x + PAGE_SURFACE_BOUNDS.width / 2,
			y: PAGE_SURFACE_BOUNDS.y + PAGE_SURFACE_BOUNDS.height / 2,
		},
		size: { width: PAGE_SURFACE_BOUNDS.width, height: PAGE_SURFACE_BOUNDS.height },
	},
	slots: [],
	appearance: {
		rotateIconBackgroundTone: 0.5,
		splitIconBackgroundTone: 0.7,
		gatherIconBackgroundTone: 0.7,
		rotatePageBackgroundTone: 0.6,
		louverBackgroundTone: 0.5,
	},
	horizontalSinkDepth: -38,
	timeline: { phase: "tracking" as const },
};

function louverContext(mode: 9 | 12 | 16 | 20 = 12) {
	const layout = createDesktopLayout(mode);
	const slots = Array.from({ length: layout.mode.capacity }, (_, slotIndex) => ({
		slotIndex,
		row: Math.floor(slotIndex / layout.mode.columns),
		column: slotIndex % layout.mode.columns,
		center: cellCenter(layout, slotIndex),
		size: { width: layout.cellWidth, height: layout.cellHeight },
	}));
	return {
		...context,
		surface: {
			center: {
				x: layout.pageSurfaceBounds.x + layout.pageSurfaceBounds.width / 2,
				y: layout.pageSurfaceBounds.y + layout.pageSurfaceBounds.height / 2,
			},
			size: {
				width: layout.pageSurfaceBounds.width,
				height: layout.pageSurfaceBounds.height,
			},
		},
		slots,
	};
}

function splitState(state: Readonly<PageMotionEffectState>) {
	if (state.effectId !== "split-icon") throw new Error("Expected split-icon effect state");
	return state;
}

function gatherState(state: Readonly<PageMotionEffectState>) {
	if (state.effectId !== "gather-icon") throw new Error("Expected gather-icon effect state");
	return state;
}

describe("page motion strategies", () => {
	it("catalogs the four available and three retired original effect values", () => {
		expect(
			PAGE_EFFECT_CATALOG.map(({ originalValue, originalAvailability }) => [
				originalValue,
				originalAvailability,
			]),
		).toEqual([
			[0, "available"],
			[1, "retired"],
			[2, "retired"],
			[3, "available"],
			[4, "available"],
			[5, "retired"],
			[6, "available"],
		]);
	});

	it("samples every page into one total default-effect frame", () => {
		const frame = defaultPageMotionStrategy.sample(context);
		expect(frame.effectId).toBe("default");
		expect(frame.requirements).toEqual({
			pageProjection: "affine",
			slotProjection: "inherit-page",
		});
		const projectedCenters = frame.pages.map(({ pose }) => projectPoint(pose.position));
		for (const [index, center] of projectedCenters.entries()) {
			expect(center.x).toBeCloseTo(index * 1080);
			expect(center.y).toBeCloseTo(context.surface.center.y);
		}
		const first = projectPlane(frame.pages[0]!.pose, context.surface.size);
		const second = projectPlane(frame.pages[1]!.pose, context.surface.size);
		expect(second.topLeft.x - first.topRight.x).toBeGreaterThan(0);
		expect(frame.pages.every(({ pose }) => pose.rotation.x === 0 && pose.rotation.y === 0)).toBe(
			true,
		);
		expect(frame.slots).toEqual([]);
		expect(frame.auxiliaries).toEqual([]);
	});

	it("resolves only implemented strategies without falling back to a wrong effect", () => {
		expect(pageMotionRegistry.implementedEffects).toEqual([
			"default",
			"rotate-page",
			"louver",
			"switch-card",
			"rotate-icon",
			"split-icon",
			"gather-icon",
		]);
		expect(pageMotionRegistry.resolve("default")).toBe(defaultPageMotionStrategy);
		expect(pageMotionRegistry.resolve("rotate-icon")).toBe(rotateIconMotionStrategy);
		expect(pageMotionRegistry.resolve("split-icon")).toBe(splitIconMotionStrategy);
		expect(pageMotionRegistry.resolve("rotate-page")).toBe(rotatePageMotionStrategy);
		expect(pageMotionRegistry.resolve("louver")).toBe(louverMotionStrategy);
		expect(pageMotionRegistry.resolve("gather-icon")).toBe(gatherIconMotionStrategy);
		expect(pageMotionRegistry.resolve("switch-card")).toBe(switchCardMotionStrategy);
		expect(pageMotionRegistry.implementedId("rotate-page")).toBe("rotate-page");
		expect(pageMotionRegistry.implementedId("switch-card")).toBe("switch-card");
		expect(pageMotionRegistry.implementedId("louver")).toBe("louver");
		expect(pageMotionRegistry.implementedId("split-icon")).toBe("split-icon");
		expect(() =>
			createPageMotionRegistry([defaultPageMotionStrategy, defaultPageMotionStrategy]),
		).toThrow(/Duplicate page motion strategy/);
	});

	it("samples the original touch-origin rotate-icon wave and physical Cell body", () => {
		const source = louverContext(9);
		const frame = rotateIconMotionStrategy.sample({
			...source,
			anchorPageIndex: 0,
			gestureOrigin: source.slots[0]!.center,
			pageOffset: -270,
		});
		const current = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === 0 && slotIndex === 0,
		)!;
		const incoming = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === 1 && slotIndex === 0,
		)!;
		const originBody = frame.slotBodies[0]!;
		const adjacentBody = frame.slotBodies[1]!;
		const farBody = frame.slotBodies[8]!;

		expect(rotateIconMotionStrategy.settleDurationMs).toBe(400);
		expect(frame.requirements).toEqual({
			pageProjection: "affine",
			slotProjection: "projective",
			pageOverflow: "over-chrome",
		});
		expect(frame.camera?.center).toEqual(source.surface.center);
		expect(current.pose.rotation.y).toBeCloseTo(-Math.PI / 3);
		expect(current.pose.position.x - source.slots[0]!.center.x).toBeCloseTo(-12.99, 2);
		expect(current.pose.position.z).toBeCloseTo(-7.5);
		expect(current.visible).toBe(true);
		expect(incoming.pose.rotation.y).toBeCloseTo((Math.PI * 2) / 3);
		expect(incoming.pose.position.z).toBeCloseTo(-22.5);
		expect(incoming.visible).toBe(false);
		expect(originBody.pose.rotation.y).toBeCloseTo(-Math.PI / 3);
		expect(originBody.pose.position.z).toBe(-15);
		expect(originBody.size.depth).toBe(30);
		expect(originBody.shadow).toEqual({
			sampleIndex: 60,
			alpha: expect.closeTo(2 / 3),
		});
		// These values only keep submission deterministic. Inter-Cell occlusion
		// depends on the renderer's per-vertex depth, not on whole-Cell zIndex.
		expect(originBody.renderOrder).toBeLessThan(adjacentBody.renderOrder);
		expect(originBody.renderOrder).toBeLessThan(current.renderOrder);
		// Corner-to-corner distance 4 consumes the complete 0.25 delay span.
		expect(farBody.pose.rotation.y).toBe(0);
		expect(farBody.visible).toBe(false);
		expect(frame.auxiliaries).toEqual([
			{ kind: "background-tone", multiplier: 0.5 },
			{ kind: "page-edge-shadows", alpha: 1 },
		]);
	});

	it.each([12, 16, 20] as const)(
		"extends the recovered maximum-distance rotate-icon delay to %i-cell grids",
		(mode) => {
			const source = louverContext(mode);
			const frame = rotateIconMotionStrategy.sample({
				...source,
				anchorPageIndex: 0,
				gestureOrigin: source.slots[0]!.center,
				pageOffset: -270,
			});
			const far = frame.slotBodies.at(-1)!;
			const adjacent = frame.slotBodies[1]!;
			const maxDistance = source.slots.at(-1)!.row + source.slots.at(-1)!.column;
			const expectedAdjacentAngle = ((0.25 - 0.25 / maxDistance) * Math.PI) / 0.75;

			expect(frame.slotBodies).toHaveLength(source.slots.length);
			expect(far.pose.rotation.y).toBe(0);
			expect(adjacent.pose.rotation.y).toBeCloseTo(-expectedAdjacentAngle);
		},
	);

	it.each([
		{
			name: "backward from the first page",
			anchorPageIndex: 0,
			pageOffset: 270,
			boundaryPageIndex: -1,
			bodyRotation: Math.PI / 3,
			shadowSampleIndex: 30,
		},
		{
			name: "forward from the last page",
			anchorPageIndex: 2,
			pageOffset: -2430,
			boundaryPageIndex: 3,
			bodyRotation: -Math.PI / 3,
			shadowSampleIndex: 60,
		},
	] as const)(
		"keeps the original 4x4 direction and boundary source $name",
		({ anchorPageIndex, pageOffset, boundaryPageIndex, bodyRotation, shadowSampleIndex }) => {
			const source = louverContext(16);
			const frame = rotateIconMotionStrategy.sample({
				...source,
				anchorPageIndex,
				gestureOrigin: source.slots[0]!.center,
				pageOffset,
			});
			const boundarySlots = frame.slots.filter(({ source }) => source === "boundary-empty");

			expect(boundarySlots).toHaveLength(source.slots.length);
			expect(boundarySlots.every(({ pageIndex }) => pageIndex === boundaryPageIndex)).toBe(true);
			expect(frame.slotBodies[0]!.pose.rotation.y).toBeCloseTo(bodyRotation);
			expect(frame.slotBodies[0]!.shadow.sampleIndex).toBe(shadowSampleIndex);
		},
	);

	it("samples the original gather-icon midpoint geometry, brightness and complete Cell grid", () => {
		const source = louverContext(9);
		const initial = {
			pageOffset: 0,
			pageStride: 1080,
			gestureOrigin: source.surface.center,
			timeMs: 0,
			timeline: { phase: "tracking" as const },
		};
		const run = gatherIconMotionStrategy.createEffectRun!(initial);
		const effectState = gatherState(run.sample({ ...initial, pageOffset: -540, timeMs: 100 }));
		const frame = gatherIconMotionStrategy.sample({
			...source,
			pageOffset: -540,
			effectState,
		});
		const first = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === 0 && slotIndex === 0,
		)!;
		const emptyCell = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === 0 && slotIndex === 1,
		)!;
		const last = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === 0 && slotIndex === 8,
		)!;

		expect(gatherIconMotionStrategy.settleDurationMs).toBe(300);
		expect(gatherIconMotionStrategy.prewarmRequirements).toEqual({
			pageProjection: "affine",
			slotProjection: "projective",
			slotOuterShadow: true,
		});
		expect(frame.requirements).toEqual(gatherIconMotionStrategy.prewarmRequirements);
		expect(first.pose.position).toEqual({
			x: expect.closeTo(source.surface.center.x - source.slots[0]!.size.width * (2 / 3) - 540),
			y: expect.closeTo(source.surface.center.y - source.slots[0]!.size.height * 0.67391306),
			z: -8,
		});
		expect(first.colorMultiplier).toBeCloseTo(0.6);
		expect(first.outerShadow).toEqual({ alpha: 1 });
		expect(emptyCell.visible).toBe(true);
		expect(emptyCell.outerShadow).toEqual({ alpha: 1 });
		expect(last.pose.position.z).toBe(0);
		expect(last.colorMultiplier).toBe(1);
		expect(frame.auxiliaries).toEqual([
			{ kind: "background-tone", multiplier: 0.7 },
			{ kind: "page-edge-shadows", alpha: 1 },
		]);
	});

	it.each([12, 16, 20] as const)(
		"extends the recovered gather-icon row family to %i-cell grids without changing endpoints",
		(mode) => {
			const source = louverContext(mode);
			const initial = {
				pageOffset: 0,
				pageStride: 1080,
				gestureOrigin: source.surface.center,
				timeMs: 0,
				timeline: { phase: "tracking" as const },
			};
			const run = gatherIconMotionStrategy.createEffectRun!(initial);
			const effectState = gatherState(run.sample({ ...initial, pageOffset: -540 }));
			const frame = gatherIconMotionStrategy.sample({
				...source,
				pageOffset: -540,
				effectState,
			});
			const current = frame.slots.filter(({ pageIndex, visible }) => pageIndex === 0 && visible);

			expect(current).toHaveLength(mode);
			expect(current[0]!.pose.position.z).toBe(-(mode - 1));
			expect(current.at(-1)!.pose.position.z).toBe(0);
			expect(current.at(-1)!.colorMultiplier).toBe(1);
		},
	);

	it("retains gather-icon pivot hysteresis across an interrupted settle and returns affine at idle", () => {
		const source = louverContext(16);
		const initial = {
			pageOffset: 0,
			pageStride: 1080,
			gestureOrigin: source.surface.center,
			timeMs: 0,
			timeline: { phase: "tracking" as const },
		};
		const run = gatherIconMotionStrategy.createEffectRun!(initial);
		const beyondPage = gatherState(run.sample({ ...initial, pageOffset: -1188 }));
		const reversed = gatherState(run.sample({ ...initial, pageOffset: -432 }));
		const resumed = gatherIconMotionStrategy.createEffectRun!(
			{ ...initial, pageOffset: -432, timeMs: 100 },
			reversed,
		);
		const interrupted = gatherState(resumed.sample({ ...initial, pageOffset: -432 }));
		const idle = gatherIconMotionStrategy.sample({
			...source,
			pageOffset: -1080,
			timeline: { phase: "idle" },
		});

		expect(beyondPage.pivotPage).toBe(1);
		expect(reversed.pivotPage).toBe(1);
		expect(interrupted.pivotPage).toBe(1);
		expect(idle.effectId).toBe("gather-icon");
		expect(idle.requirements).toEqual({
			pageProjection: "affine",
			slotProjection: "inherit-page",
		});
		expect(idle.slots).toEqual([]);
	});

	it("keeps rotate-icon ownership anchored across the midpoint and returns affine at idle", () => {
		const source = louverContext(12);
		const active = rotateIconMotionStrategy.sample({
			...source,
			anchorPageIndex: 0,
			gestureOrigin: source.slots[0]!.center,
			pageOffset: -648,
		});
		const idle = rotateIconMotionStrategy.sample({
			...source,
			anchorPageIndex: 1,
			pageOffset: -1080,
			horizontalSinkDepth: -240,
			timeline: { phase: "idle" },
		});

		expect(active.slotBodies[0]!.pose.rotation.y).toBeCloseTo((-Math.PI * 4) / 5);
		expect(active.slots.filter(({ visible, slotIndex }) => visible && slotIndex === 0)).toEqual([
			expect.objectContaining({ pageIndex: 1 }),
		]);
		expect(idle.effectId).toBe("rotate-icon");
		expect(idle.requirements).toEqual({
			pageProjection: "affine",
			slotProjection: "inherit-page",
		});
		expect(idle.pages.every(({ pose }) => pose.position.z === 0)).toBe(true);
		expect(idle.slotBodies).toEqual([]);
	});

	it("accumulates the original path-dependent split response and pivot hysteresis", () => {
		const initial = {
			pageOffset: 0,
			pageStride: 1080,
			gestureOrigin: { x: 120, y: 240 },
			timeMs: 1000,
			timeline: { phase: "tracking" as const },
		};
		const run = splitIconMotionStrategy.createEffectRun!(initial);
		expect(
			splitState(run.sample({ ...initial, pageOffset: -108, timeMs: 1100 })).splitX,
		).toBeCloseTo(0.0008);
		const second = splitState(run.sample({ ...initial, pageOffset: -216, timeMs: 1200 }));
		expect(second.splitX).toBeCloseTo(0.0072);

		const beyondPage = splitState(run.sample({ ...initial, pageOffset: -1188, timeMs: 6000 }));
		expect(beyondPage.pivotPage).toBe(1);
		const reversed = splitState(run.sample({ ...initial, pageOffset: -432, timeMs: 6100 }));
		expect(reversed.pivotPage).toBe(1);
		const resumed = splitIconMotionStrategy.createEffectRun!(
			{
				...initial,
				pageOffset: -432,
				gestureOrigin: { x: 900, y: 1600 },
				timeMs: 6150,
			},
			reversed,
		);
		const interrupted = splitState(resumed.sample({ ...initial, pageOffset: -432, timeMs: 6150 }));
		expect(interrupted.pivotPage).toBe(1);
		expect(interrupted.touchOriginY).toBe(initial.gestureOrigin.y);

		const settled = splitState(
			run.sample({
				...initial,
				pageOffset: -756,
				timeMs: 6200,
				timeline: { phase: "settling", progress: 0.5, fromOffset: -432, toOffset: -1080 },
			}),
		);
		expect(settled.splitX).toBeCloseTo(reversed.splitX * 0.125);
		expect(settled.pageSpanSplitX).toBeCloseTo(settled.splitX);
	});

	it("maps keyboard page displacement into the split-icon release timeline", () => {
		const forwardInitial = {
			pageOffset: 0,
			pageStride: 1080,
			gestureOrigin: { x: 120, y: 240 },
			timeMs: 1000,
			timeline: { phase: "tracking" as const },
		};
		const forwardRun = splitIconMotionStrategy.createEffectRun!(forwardInitial);
		const forward = splitState(
			forwardRun.sample({
				...forwardInitial,
				pageOffset: -540,
				timeMs: 1250,
				timeline: {
					phase: "programmatic",
					progress: 0.5,
					fromOffset: 0,
					toOffset: -1080,
				},
			}),
		);
		expect(forward.splitX).toBeCloseTo(0.125);
		expect(forward.pageSpanSplitX).toBeCloseTo(forward.splitX);

		const reverseInitial = { ...forwardInitial, pageOffset: -1080 };
		const reverseRun = splitIconMotionStrategy.createEffectRun!(reverseInitial);
		const reverse = splitState(
			reverseRun.sample({
				...reverseInitial,
				pageOffset: -540,
				timeMs: 1250,
				timeline: {
					phase: "programmatic",
					progress: 0.5,
					fromOffset: -1080,
					toOffset: 0,
				},
			}),
		);
		expect(reverse.splitX).toBeCloseTo(-0.125);
		expect(reverse.pageSpanSplitX).toBeCloseTo(reverse.splitX);

		const completed = splitState(
			forwardRun.sample({
				...forwardInitial,
				pageOffset: -1080,
				timeMs: 1500,
				timeline: {
					phase: "programmatic",
					progress: 1,
					fromOffset: 0,
					toOffset: -1080,
				},
			}),
		);
		expect(completed.splitX).toBe(0);
		expect(completed.pageSpanSplitX).toBe(0);
	});

	it("samples the original split-icon row/column geometry and shared background treatment", () => {
		const source = louverContext(9);
		const initial = {
			pageOffset: 0,
			pageStride: 1080,
			gestureOrigin: source.slots[0]!.center,
			timeMs: 0,
			timeline: { phase: "tracking" as const },
		};
		const run = splitIconMotionStrategy.createEffectRun!(initial);
		const effectState = splitState(run.sample({ ...initial, pageOffset: -270, timeMs: 5000 }));
		const frame = splitIconMotionStrategy.sample({
			...source,
			pageOffset: -270,
			// A settle interruption may have a new pointer-down row. The effect
			// state must retain the original row selected by onStartScroll().
			gestureOrigin: source.slots[8]!.center,
			effectState,
		});
		const topLeft = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === 0 && slotIndex === 0,
		)!;
		const bottomRight = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === 0 && slotIndex === 8,
		)!;

		expect(splitIconMotionStrategy.settleDurationMs).toBe(500);
		expect(splitIconMotionStrategy.prewarmRequirements).toEqual({
			pageProjection: "affine",
			slotProjection: "projective",
		});
		expect(effectState.splitX).toBeCloseTo(0.25);
		expect(effectState.pageSpanSplitX).toBe(0);
		expect(frame.requirements).toEqual({
			pageProjection: "affine",
			slotProjection: "projective",
		});
		expect(frame.slots).toHaveLength(source.pageCount * source.slots.length);
		// Source order: this tracking frame uses old split=0 for the Page span,
		// while its Cells already consume the newly accumulated split=0.25.
		expect(topLeft.pose.position.x - source.slots[0]!.center.x).toBeCloseTo(-310);
		expect(bottomRight.pose.position.x - source.slots[8]!.center.x).toBeCloseTo(-170);
		expect(frame.slotBodies).toEqual([]);
		expect(frame.auxiliaries).toEqual([
			{ kind: "background-tone", multiplier: 0.7 },
			{ kind: "page-edge-shadows", alpha: 1 },
		]);
	});

	it.each([
		[12, 200],
		[16, 280],
		[20, 280],
	] as const)(
		"extends the recovered split-icon physical row span to %i-cell grids",
		(mode, expectedOffset) => {
			const source = louverContext(mode);
			const effectState = {
				effectId: "split-icon",
				pivotPage: 0,
				touchOriginY: source.slots[0]!.center.y,
				splitX: 0.5,
				pageSpanSplitX: 0.5,
			} as const;
			const frame = splitIconMotionStrategy.sample({
				...source,
				pageOffset: 0,
				gestureOrigin: source.slots[0]!.center,
				effectState,
			});
			const lastSlot = source.slots.at(-1)!;
			const lastFrame = frame.slots.find(
				({ pageIndex, slotIndex }) => pageIndex === 0 && slotIndex === lastSlot.slotIndex,
			)!;
			// Every recovered grid spans 400px from the touched row to the far row.
			// Mode 12 retains the three-column branch's fixed trailing edge; the
			// four-column modes add the original 160px cross-column span.
			expect(lastFrame.pose.position.x - lastSlot.center.x).toBeCloseTo(expectedOffset);
		},
	);

	it("keeps rotate-page idle on the live affine tree", () => {
		const frame = rotatePageMotionStrategy.sample({
			...context,
			pageOffset: 0,
			timeline: { phase: "idle" },
		});
		expect(frame.effectId).toBe("rotate-page");
		expect(frame.requirements).toEqual({
			pageProjection: "affine",
			slotProjection: "inherit-page",
		});
		expect(frame.pages.every(({ pose }) => pose.position.z === 0)).toBe(true);
		expect(frame.auxiliaries).toEqual([]);
	});

	it("keeps the value-0 sink feedback out of the active rotate-page geometry", () => {
		const withoutSink = rotatePageMotionStrategy.sample({
			...context,
			pageOffset: -270,
			horizontalSinkDepth: 0,
		});
		const withSink = rotatePageMotionStrategy.sample({
			...context,
			pageOffset: -270,
			horizontalSinkDepth: -240,
		});

		expect(defaultPageMotionStrategy.depthFeedback).toBe("original-horizontal-sink");
		expect(rotatePageMotionStrategy.depthFeedback).toBe("none");
		expect(withSink.pages.map(({ pose }) => pose.position)).toEqual(
			withoutSink.pages.map(({ pose }) => pose.position),
		);
	});

	it("samples the original page-width/2 rotate-page arc and page-centered camera", () => {
		const frame = rotatePageMotionStrategy.sample({ ...context, pageOffset: -270 });
		const current = frame.pages[0]!;
		const next = frame.pages[1]!;

		expect(frame.requirements).toEqual({
			pageProjection: "projective",
			slotProjection: "inherit-page",
		});
		expect(frame.camera?.center).toEqual(context.surface.center);
		expect(current.visible).toBe(true);
		expect(current.pose.rotation.y).toBeCloseTo(-Math.PI / 8);
		expect(current.pose.position.x).toBeCloseTo(311.1, 1);
		expect(current.pose.position.z).toBeCloseTo(-206.64, 1);
		expect(next.visible).toBe(true);
		expect(next.pose.rotation.y).toBeCloseTo((Math.PI * 3) / 8);
		expect(next.pose.position.x).toBeCloseTo(1016.64, 1);
		expect(next.pose.position.z).toBeCloseTo(-498.9, 1);
		expect(frame.surfaceShadow).toEqual({
			kind: "rotate-page-fold",
			pageIndices: [0, 1],
		});
		expect(frame.pages[2]!.visible).toBe(false);
		expect(frame.auxiliaries).toEqual([
			{ kind: "background-tone", multiplier: expect.closeTo(0.4) },
			{ kind: "page-edge-shadows", alpha: 1 },
		]);
	});

	it("reuses one visual empty-page source beyond both desktop boundaries", () => {
		const beforeFirst = rotatePageMotionStrategy.sample({ ...context, pageOffset: 270 });
		const afterLast = rotatePageMotionStrategy.sample({ ...context, pageOffset: -2430 });

		expect(beforeFirst.pages.filter(({ source }) => source === "boundary-empty")).toEqual([
			expect.objectContaining({ pageIndex: -1, source: "boundary-empty", visible: true }),
		]);
		expect(beforeFirst.surfaceShadow).toEqual({
			kind: "rotate-page-fold",
			pageIndices: [0, -1],
		});
		expect(afterLast.pages.filter(({ source }) => source === "boundary-empty")).toEqual([
			expect.objectContaining({ pageIndex: 3, source: "boundary-empty", visible: true }),
		]);
		expect(afterLast.surfaceShadow).toEqual({
			kind: "rotate-page-fold",
			pageIndices: [2, 3],
		});
		expect(beforeFirst.pages.filter(({ source }) => source === "desktop-page")).toHaveLength(
			context.pageCount,
		);
		expect(afterLast.pages.filter(({ source }) => source === "desktop-page")).toHaveLength(
			context.pageCount,
		);
	});

	it("uses the original piecewise background material tone and full edge shadows", () => {
		const lightingAt = (pageOffset: number) => {
			const frame = rotatePageMotionStrategy.sample({ ...context, pageOffset });
			const edges = frame.auxiliaries.find(({ kind }) => kind === "page-edge-shadows");
			const background = frame.auxiliaries.find(({ kind }) => kind === "background-tone");
			if (!edges || edges.kind !== "page-edge-shadows") throw new Error("Missing edge shadows");
			if (!background || background.kind !== "background-tone") {
				throw new Error("Missing background tone");
			}
			return {
				edgeAlpha: edges.alpha,
				backgroundMultiplier: background.multiplier,
			};
		};

		expect(lightingAt(0)).toEqual({
			edgeAlpha: 1,
			backgroundMultiplier: expect.closeTo(0.2),
		});
		expect(lightingAt(-270)).toEqual({
			edgeAlpha: 1,
			backgroundMultiplier: expect.closeTo(0.4),
		});
		expect(lightingAt(-539.999)).toEqual({
			edgeAlpha: 1,
			backgroundMultiplier: expect.closeTo(0.6),
		});
		expect(lightingAt(-540)).toEqual({
			edgeAlpha: 1,
			backgroundMultiplier: expect.closeTo(0.6),
		});
		expect(lightingAt(-810)).toEqual(lightingAt(-270));
		expect(lightingAt(-1080)).toEqual(lightingAt(0));

		const specialThemeFrame = rotatePageMotionStrategy.sample({
			...context,
			pageOffset: -540,
			appearance: {
				rotateIconBackgroundTone: 0.5,
				splitIconBackgroundTone: 0.7,
				gatherIconBackgroundTone: 0.7,
				rotatePageBackgroundTone: 0.65,
				louverBackgroundTone: 0.5,
			},
		});
		expect(specialThemeFrame.auxiliaries).toContainEqual({
			kind: "background-tone",
			multiplier: expect.closeTo(0.65),
		});
	});

	it("assigns the one shared fold-shadow mesh to the two visible pages", () => {
		const shadowAt = (pageOffset: number) =>
			rotatePageMotionStrategy.sample({ ...context, pageOffset }).surfaceShadow;

		expect(shadowAt(0)).toEqual({ kind: "rotate-page-fold", pageIndices: [0, 1] });
		expect(shadowAt(-270)).toEqual({ kind: "rotate-page-fold", pageIndices: [0, 1] });
		expect(shadowAt(-540)).toEqual({ kind: "rotate-page-fold", pageIndices: [0, 1] });
		expect(shadowAt(-1080)).toEqual({ kind: "rotate-page-fold", pageIndices: [1, 2] });
	});

	it("samples the phone-horizontal louver as one triangular prism per grid slot", () => {
		const source = louverContext(12);
		const frame = louverMotionStrategy.sample({ ...source, pageOffset: -270 });
		const current = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === 0 && slotIndex === 0,
		)!;
		const incoming = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === 1 && slotIndex === 0,
		)!;
		const boundary = frame.slots.find(
			({ pageIndex, slotIndex }) => pageIndex === -1 && slotIndex === 0,
		)!;

		expect(frame.requirements).toEqual({
			pageProjection: "affine",
			slotProjection: "projective",
			pageOverflow: "over-chrome",
		});
		expect(frame.camera?.center).toEqual(source.surface.center);
		expect(current.source).toBe("desktop-page");
		expect(current.visible).toBe(true);
		expect(current.pose.rotation.y).toBeCloseTo(-Math.PI / 6);
		expect(current.pose.position.x).toBeCloseTo(source.slots[0]!.center.x - 51.96, 1);
		expect(current.pose.position.z).toBeCloseTo(-13.92, 1);
		expect(incoming.pose.rotation.y).toBeCloseTo(Math.PI / 2);
		expect(incoming.pose.position.z).toBeCloseTo(-103.92, 1);
		expect(boundary.source).toBe("boundary-empty");
		expect(boundary.pose.rotation.y).toBeCloseTo((-Math.PI * 5) / 6);
		expect(
			frame.slots
				.filter(({ visible }) => visible)
				.every(
					({ surfaceLighting }) =>
						surfaceLighting?.kind === "original-directional" &&
						surfaceLighting.lightDirection.x === 0 &&
						surfaceLighting.lightDirection.y === 0 &&
						surfaceLighting.lightDirection.z === -1,
				),
		).toBe(true);
		expect(frame.pages.every(({ visible }) => !visible)).toBe(true);
		expect(frame.surfaceShadow).toEqual({
			kind: "louver-columns",
			columnAngles: [
				{ column: 0, angle: expect.closeTo(-Math.PI / 6) },
				{ column: 1, angle: expect.closeTo(-Math.PI / 6) },
				{ column: 2, angle: expect.closeTo(-Math.PI / 6) },
			],
		});
		expect(frame.auxiliaries).toEqual([
			{ kind: "background-tone", multiplier: 0.5 },
			{ kind: "page-edge-shadows", alpha: 1 },
		]);
	});

	it.each([9, 12, 16, 20] as const)(
		"describes every physical slot and column in %i-cell louver mode",
		(mode) => {
			const source = louverContext(mode);
			const frame = louverMotionStrategy.sample({ ...source, pageOffset: -270 });
			const desktopSlots = frame.slots.filter(({ source }) => source === "desktop-page");
			const shadow = frame.surfaceShadow;

			expect(desktopSlots).toHaveLength(source.pageCount * source.slots.length);
			expect(shadow?.kind).toBe("louver-columns");
			if (shadow?.kind !== "louver-columns") throw new Error("Missing louver shadow frame");
			expect(shadow.columnAngles).toHaveLength(mode === 9 || mode === 12 ? 3 : 4);
		},
	);

	it("applies the original per-column Back.OUT settle wave after one linear pivot", () => {
		const source = louverContext(12);
		const frame = louverMotionStrategy.sample({
			...source,
			pageOffset: -945,
			timeline: {
				phase: "settling",
				progress: 0.5,
				fromOffset: 0,
				toOffset: -1080,
			},
		});
		const currentAngles = [0, 1, 2].map(
			(slotIndex) =>
				frame.slots.find(
					({ pageIndex, slotIndex: index }) => pageIndex === 1 && index === slotIndex,
				)!.pose.rotation.y,
		);

		// Forward 3-column overshoots are [3,2,1], producing page positions
		// [1.25, 1.125, 1] at raw progress 0.5 around the shared pivot page 1.
		expect(currentAngles[0]).toBeCloseTo(-Math.PI / 6);
		expect(currentAngles[1]).toBeCloseTo(-Math.PI / 12);
		expect(currentAngles[2]).toBeCloseTo(0);
	});

	it("reverses the original four-column Back.OUT settle wave", () => {
		const source = louverContext(16);
		const frame = louverMotionStrategy.sample({
			...source,
			pageOffset: -135,
			timeline: {
				phase: "settling",
				progress: 0.5,
				fromOffset: -1080,
				toOffset: 0,
			},
		});
		const shadow = frame.surfaceShadow;
		if (shadow?.kind !== "louver-columns") throw new Error("Missing louver shadow frame");

		// Source `f.a(float,float)`: reverse four-column overshoots [0,1,2,3].
		expect(shadow.columnAngles.map(({ angle }) => angle)).toEqual([
			expect.closeTo((Math.PI * 7) / 12),
			expect.closeTo((Math.PI * 2) / 3),
			expect.closeTo((Math.PI * 3) / 4),
			expect.closeTo((Math.PI * 5) / 6),
		]);
	});

	it("keeps both original empty boundary sources when a single-page prism needs them", () => {
		const source = louverContext(9);
		const frame = louverMotionStrategy.sample({ ...source, pageCount: 1, pageOffset: 0 });
		const boundaries = frame.slots.filter(({ source }) => source === "boundary-empty");

		expect(boundaries.filter(({ pageIndex }) => pageIndex === -1)).toHaveLength(
			source.slots.length,
		);
		expect(boundaries.filter(({ pageIndex }) => pageIndex === 1)).toHaveLength(source.slots.length);
		expect(frame.slots.filter(({ source }) => source === "desktop-page")).toHaveLength(
			source.slots.length,
		);
	});

	it("returns louver to the affine source tree at idle and rejects incomplete settle input", () => {
		const source = louverContext(12);
		const idle = louverMotionStrategy.sample({
			...source,
			pageOffset: -1080,
			horizontalSinkDepth: -240,
			timeline: { phase: "idle" },
		});
		expect(idle.effectId).toBe("louver");
		expect(idle.requirements).toEqual({
			pageProjection: "affine",
			slotProjection: "inherit-page",
		});
		expect(idle.pages.every(({ pose }) => pose.position.z === 0)).toBe(true);
		expect(() =>
			louverMotionStrategy.sample({
				...source,
				timeline: { phase: "settling", progress: 0.5 },
			}),
		).toThrow(/complete raw timeline/);
	});

	it("rejects ambiguous physical slots before constructing prism faces", () => {
		const source = louverContext(12);
		expect(() =>
			louverMotionStrategy.sample({
				...source,
				slots: source.slots.map((slot, index) =>
					index === 1 ? { ...slot, slotIndex: source.slots[0]!.slotIndex } : slot,
				),
			}),
		).toThrow(/unique physical slot indices/);
	});

	it("switches rotate-page ownership at half a page without changing the folded geometry", () => {
		const before = rotatePageMotionStrategy.sample({ ...context, pageOffset: -539.999 });
		const after = rotatePageMotionStrategy.sample({ ...context, pageOffset: -540 });

		expect(before.pages[0]!.pose.position.x).toBeCloseTo(after.pages[0]!.pose.position.x, 2);
		expect(before.pages[1]!.pose.position.x).toBeCloseTo(after.pages[1]!.pose.position.x, 2);
		expect(after.pages[0]!.pose.rotation.y).toBeCloseTo(-Math.PI / 4);
		expect(after.pages[1]!.pose.rotation.y).toBeCloseTo(Math.PI / 4);
	});

	it("samples the original forward switch-card stack and cubic shade", () => {
		const frame = switchCardMotionStrategy.sample({ ...context, pageOffset: -270 });
		const current = frame.pages[0]!;
		const incoming = frame.pages[1]!;

		expect(frame.requirements).toEqual({
			pageProjection: "projective",
			slotProjection: "inherit-page",
		});
		expect(switchCardMotionStrategy.depthFeedback).toBe("none");
		expect(current.visible).toBe(true);
		expect(current.pose.position).toEqual({
			x: context.surface.center.x,
			y: context.surface.center.y,
			z: 0,
		});
		expect(current.pose.scale).toBeCloseTo(0.95);
		expect(current.renderOrder).toBe(-24);
		expect(incoming.visible).toBe(true);
		expect(incoming.pose.position.x).toBeCloseTo(context.surface.center.x + 810);
		expect(incoming.pose.scale).toBe(1);
		expect(incoming.renderOrder).toBe(0);
		expect(frame.pages[2]!.visible).toBe(false);
		expect(frame.auxiliaries).toEqual([
			{ kind: "background-tone", multiplier: 0.9 },
			{
				kind: "color-overlay",
				color: 0x000000,
				alpha: expect.closeTo(0.3584375),
				renderOrder: -1,
			},
		]);
	});

	it("samples the asymmetric backward switch-card reveal and exact-page shade reset", () => {
		const frame = switchCardMotionStrategy.sample({ ...context, pageOffset: -810 });
		const aligned = switchCardMotionStrategy.sample({ ...context, pageOffset: -1080 });
		const shade = frame.auxiliaries.find(({ kind }) => kind === "color-overlay");
		const alignedShade = aligned.auxiliaries.find(({ kind }) => kind === "color-overlay");
		if (shade?.kind !== "color-overlay" || alignedShade?.kind !== "color-overlay") {
			throw new Error("Missing switch-card shade");
		}

		expect(frame.pages[0]!.pose.scale).toBeCloseTo(0.85);
		expect(frame.pages[0]!.renderOrder).toBe(-24);
		expect(frame.pages[1]!.pose.position.x).toBeCloseTo(context.surface.center.x + 270);
		expect(frame.pages[1]!.renderOrder).toBe(0);
		expect(shade.alpha).toBeCloseTo(0.6103125);
		expect(aligned.pages[0]!.pose.scale).toBeCloseTo(0.8);
		expect(aligned.pages[1]!.pose.position.x).toBeCloseTo(context.surface.center.x);
		expect(alignedShade.alpha).toBe(0);
	});

	it("keeps switch-card geometry and shade continuous across midpoint ownership", () => {
		const before = switchCardMotionStrategy.sample({ ...context, pageOffset: -539.999 });
		const after = switchCardMotionStrategy.sample({ ...context, pageOffset: -540 });
		const beforeShade = before.auxiliaries.find(({ kind }) => kind === "color-overlay");
		const afterShade = after.auxiliaries.find(({ kind }) => kind === "color-overlay");
		if (beforeShade?.kind !== "color-overlay" || afterShade?.kind !== "color-overlay") {
			throw new Error("Missing switch-card shade");
		}

		expect(before.pages[0]!.pose.scale).toBeCloseTo(after.pages[0]!.pose.scale, 5);
		expect(before.pages[1]!.pose.position.x).toBeCloseTo(after.pages[1]!.pose.position.x, 2);
		expect(beforeShade.alpha).toBeCloseTo(afterShade.alpha, 5);
		expect(after.pages[0]!.renderOrder).toBe(-24);
		expect(after.pages[1]!.renderOrder).toBe(0);
	});

	it("uses no synthetic boundary page and releases switch-card ownership at idle", () => {
		const beforeFirst = switchCardMotionStrategy.sample({ ...context, pageOffset: 270 });
		const afterLast = switchCardMotionStrategy.sample({ ...context, pageOffset: -2430 });
		const idle = switchCardMotionStrategy.sample({
			...context,
			pageOffset: -1080,
			horizontalSinkDepth: -240,
			timeline: { phase: "idle" },
		});

		expect(
			beforeFirst.pages.filter(({ visible }) => visible).map(({ pageIndex }) => pageIndex),
		).toEqual([0]);
		expect(
			afterLast.pages.filter(({ visible }) => visible).map(({ pageIndex }) => pageIndex),
		).toEqual([2]);
		expect(
			[...beforeFirst.pages, ...afterLast.pages].every(({ source }) => source === "desktop-page"),
		).toBe(true);
		expect(idle.effectId).toBe("switch-card");
		expect(idle.requirements.pageProjection).toBe("affine");
		expect(idle.pages.every(({ pose }) => pose.position.z === 0)).toBe(true);
		expect(idle.auxiliaries).toEqual([]);
	});
});
