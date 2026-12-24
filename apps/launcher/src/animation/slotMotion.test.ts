import { describe, expect, it } from "vitest";
import { createPageSlots, moveSlot, type SlotTransitionBatch } from "../interaction/slots";
import { applySlotMotionPlan, originalSlotMotionStrategy, type SlotMotionRun } from "./slotMotion";

const texturedDirect = { presentationMode: "textured", path: "direct" } as const;

function plannedDelays<Key>(motions: ReadonlyMap<Key, { delayMs?: number }>) {
	return Object.fromEntries([...motions].map(([item, motion]) => [item, motion.delayMs]));
}

describe("original slot motion timeline", () => {
	it("interpolates reorder motion for 400 ms with Cubic.InOut", () => {
		const state = originalSlotMotionStrategy.create({
			...texturedDirect,
			from: { x: 0, y: 20, z: 0 },
			to: { x: 400, y: 220, z: 0 },
			startedAt: 1_000,
			phase: "reorder",
		});

		expect(state.sample(1_000)).toEqual({
			position: { x: 0, y: 20, z: 0 },
			done: false,
			detachedFromPageBatch: false,
		});
		expect(state.sample(1_100).position).toEqual({ x: 25, y: 32.5, z: 0 });
		expect(state.sample(1_200).position).toEqual({ x: 200, y: 120, z: 0 });
		expect(state.sample(1_400)).toEqual({
			position: { x: 400, y: 220, z: 0 },
			done: true,
			detachedFromPageBatch: false,
		});
	});

	it("holds the source during stagger delay and includes it before completion", () => {
		const state = originalSlotMotionStrategy.create({
			...texturedDirect,
			from: { x: 10, y: 20, z: 0 },
			to: { x: 110, y: 120, z: 0 },
			startedAt: 500,
			delayMs: 40,
			phase: "reorder",
		});

		expect(state.sample(539).position).toEqual({ x: 10, y: 20, z: 0 });
		expect(state.sample(540).done).toBe(false);
		expect(state.sample(940)).toEqual({
			position: { x: 110, y: 120, z: 0 },
			done: true,
			detachedFromPageBatch: false,
		});
	});

	it("uses the original Cubic.Out profile for final landing", () => {
		const state = originalSlotMotionStrategy.create({
			...texturedDirect,
			from: { x: 0, y: 0, z: 0 },
			to: { x: 400, y: 0, z: 0 },
			startedAt: 0,
			phase: "landing",
		});

		expect(state.sample(100).position.x).toBe(231.25);
		expect(state.sample(400).done).toBe(true);
	});

	it("uses the original asymmetric Dock trash-avoidance timelines", () => {
		const entering = originalSlotMotionStrategy.create({
			...texturedDirect,
			from: { x: 0, y: 0, z: 0 },
			to: { x: 400, y: 0, z: 0 },
			startedAt: 0,
			phase: "dock-avoid-enter",
		});
		const exiting = originalSlotMotionStrategy.create({
			...texturedDirect,
			from: { x: 0, y: 0, z: 0 },
			to: { x: 400, y: 0, z: 0 },
			startedAt: 0,
			phase: "dock-avoid-exit",
		});

		// Both use interpolator 14 (Cubic.Out); only the original durations differ.
		expect(entering.sample(50).position.x).toBe(231.25);
		expect(entering.sample(200).done).toBe(true);
		expect(exiting.sample(75).position.x).toBe(231.25);
		expect(exiting.sample(300).done).toBe(true);
	});

	it("uses the original 100 ms Dock enter-or-exit-area relayout", () => {
		const relayout = originalSlotMotionStrategy.create({
			...texturedDirect,
			from: { x: 0, y: 0, z: 0 },
			to: { x: 400, y: 0, z: 0 },
			startedAt: 0,
			phase: "dock-area-relayout",
		});

		expect(relayout.sample(25).position.x).toBe(231.25);
		expect(relayout.sample(100).done).toBe(true);
	});

	it("returns the lifted Cell to Z=0 inside the same landing timeline", () => {
		const state = originalSlotMotionStrategy.create({
			...texturedDirect,
			from: { x: 0, y: 0, z: 60 },
			to: { x: 400, y: 0, z: 0 },
			startedAt: 0,
			phase: "landing",
		});

		expect(state.sample(100).position.z).toBeCloseTo(25.3125);
		expect(state.sample(400).position.z).toBe(0);
	});

	it("retargets only the affected active run and preserves every omitted run", () => {
		const unaffected = originalSlotMotionStrategy.create({
			...texturedDirect,
			from: { x: 0, y: 0, z: 0 },
			to: { x: 400, y: 0, z: 0 },
			startedAt: 0,
			phase: "reorder",
		});
		const affected = originalSlotMotionStrategy.create({
			...texturedDirect,
			from: { x: 0, y: 0, z: 0 },
			to: { x: 400, y: 0, z: 0 },
			startedAt: 0,
			phase: "reorder",
		});
		const active = new Map<string, SlotMotionRun>([
			["unaffected", unaffected],
			["affected", affected],
		]);
		const current = affected.sample(100).position;

		applySlotMotionPlan(
			{
				motions: new Map([
					["affected", { delayMs: 20, path: "inline" as const, phase: "reorder" as const }],
				]),
			},
			(item, motion) => {
				active.set(
					item,
					originalSlotMotionStrategy.create({
						presentationMode: "textured",
						from: current,
						to: { x: 800, y: 0, z: 0 },
						startedAt: 100,
						delayMs: motion.delayMs,
						phase: "reorder",
						path: motion.path,
					}),
				);
			},
		);

		expect(active.get("unaffected")).toBe(unaffected);
		expect(active.get("affected")).not.toBe(affected);
		expect(unaffected.sample(200).position.x).toBe(200);
		expect(active.get("affected")?.sample(520)).toEqual({
			position: { x: 800, y: 0, z: 0 },
			done: true,
			detachedFromPageBatch: false,
		});
	});

	it("restores the original boundary presentation and PageView handoff", () => {
		const transparentWrap = originalSlotMotionStrategy.create({
			presentationMode: "transparent",
			from: { x: 0, y: 0, z: 0 },
			path: "row-wrap",
			phase: "reorder",
			startedAt: 0,
			to: { x: 100, y: 100, z: 0 },
		});
		const transparentPageWrap = originalSlotMotionStrategy.create({
			presentationMode: "transparent",
			from: { x: 0, y: 0, z: 0 },
			path: "page-wrap",
			phase: "reorder",
			startedAt: 0,
			to: { x: 100, y: 0, z: 0 },
		});
		const transparentInline = originalSlotMotionStrategy.create({
			presentationMode: "transparent",
			from: { x: 0, y: 0, z: 0 },
			path: "inline",
			phase: "reorder",
			startedAt: 0,
			to: { x: 100, y: 0, z: 0 },
		});
		const texturedWrap = originalSlotMotionStrategy.create({
			presentationMode: "textured",
			from: { x: 0, y: 0, z: 0 },
			path: "row-wrap",
			phase: "reorder",
			startedAt: 0,
			to: { x: 100, y: 100, z: 0 },
		});

		expect(transparentWrap.sample(0).detachedFromPageBatch).toBe(true);
		expect(transparentPageWrap.sample(200).detachedFromPageBatch).toBe(true);
		expect(transparentInline.sample(200).detachedFromPageBatch).toBe(false);
		expect(transparentWrap.sample(400).detachedFromPageBatch).toBe(false);
		expect(transparentWrap.samplePresentation(200)).toEqual({
			colorMultiplier: 1,
			scale: 0.001,
		});
		expect(transparentPageWrap.samplePresentation(200).scale).toBe(1);
		expect(transparentWrap.samplePresentation(400).scale).toBe(1);
		expect(texturedWrap.samplePresentation(200)).toEqual({
			colorMultiplier: 0.7,
			scale: 0.88,
		});

		const delayedWrap = originalSlotMotionStrategy.create({
			presentationMode: "transparent",
			delayMs: 40,
			from: { x: 0, y: 0, z: 0 },
			path: "row-wrap",
			phase: "reorder",
			startedAt: 0,
			to: { x: 100, y: 100, z: 0 },
		});
		expect(delayedWrap.sample(39).detachedFromPageBatch).toBe(false);
		expect(delayedWrap.sample(40).detachedFromPageBatch).toBe(true);
		expect(delayedWrap.sample(439).detachedFromPageBatch).toBe(true);
		expect(delayedWrap.sample(440)).toMatchObject({
			detachedFromPageBatch: false,
			done: true,
		});
	});
});

describe("original grid stagger planner", () => {
	it("uses independent 20 ms inline and 40 ms wrap lanes while moving toward start", () => {
		const dragged = "dragged";
		const items = Array.from({ length: 8 }, (_, index) => `item-${index + 1}`);
		const batch = moveSlot(
			{ pages: [createPageSlots([dragged, ...items], 9)], dock: [] },
			{ kind: "page", pageIndex: 0, slotIndex: 0 },
			{ kind: "page", pageIndex: 0, slotIndex: 8 },
			9,
		).transitionBatch;

		expect(
			plannedDelays(
				originalSlotMotionStrategy.plan(batch, {
					columns: 3,
					excluded: new Set([dragged]),
				}).motions,
			),
		).toEqual({
			"item-1": 0,
			"item-2": 20,
			"item-3": 0,
			"item-4": 40,
			"item-5": 60,
			"item-6": 40,
			"item-7": 80,
			"item-8": 100,
		});
	});

	it("reverses traversal and row-boundary detection while moving toward end", () => {
		const dragged = "dragged";
		const items = Array.from({ length: 8 }, (_, index) => `item-${index}`);
		const batch = moveSlot(
			{ pages: [createPageSlots([...items, dragged], 9)], dock: [] },
			{ kind: "page", pageIndex: 0, slotIndex: 8 },
			{ kind: "page", pageIndex: 0, slotIndex: 0 },
			9,
		).transitionBatch;

		expect(
			plannedDelays(
				originalSlotMotionStrategy.plan(batch, {
					columns: 3,
					excluded: new Set([dragged]),
				}).motions,
			),
		).toEqual({
			"item-7": 0,
			"item-6": 20,
			"item-5": 0,
			"item-4": 40,
			"item-3": 60,
			"item-2": 40,
			"item-1": 80,
			"item-0": 100,
		});
	});

	it("resets both lane counters on each original page and excludes the dragged item", () => {
		const dragged = "dragged";
		const batch: SlotTransitionBatch<string> = {
			direction: "toward-start",
			transitions: [
				{
					item: "page-0-inline",
					from: { kind: "page", pageIndex: 0, slotIndex: 1 },
					to: { kind: "page", pageIndex: 0, slotIndex: 0 },
				},
				{
					item: "page-0-wrap",
					from: { kind: "page", pageIndex: 0, slotIndex: 3 },
					to: { kind: "page", pageIndex: 0, slotIndex: 2 },
				},
				{
					item: "page-1-inline",
					from: { kind: "page", pageIndex: 1, slotIndex: 1 },
					to: { kind: "page", pageIndex: 1, slotIndex: 0 },
				},
				{
					item: "page-1-wrap",
					from: { kind: "page", pageIndex: 1, slotIndex: 3 },
					to: { kind: "page", pageIndex: 1, slotIndex: 2 },
				},
				{
					item: dragged,
					from: { kind: "page", pageIndex: 0, slotIndex: 8 },
					to: { kind: "page", pageIndex: 1, slotIndex: 8 },
				},
			],
		};

		expect(
			plannedDelays(
				originalSlotMotionStrategy.plan(batch, {
					columns: 3,
					excluded: new Set([dragged]),
				}).motions,
			),
		).toEqual({
			"page-0-inline": 0,
			"page-0-wrap": 0,
			"page-1-inline": 0,
			"page-1-wrap": 0,
		});
	});

	it("does not invent grid stagger for Dock or page-Dock transitions", () => {
		const batch: SlotTransitionBatch<string> = {
			direction: "direct",
			transitions: [
				{
					item: "dock-reorder",
					from: { kind: "dock", slotIndex: 1 },
					to: { kind: "dock", slotIndex: 0 },
				},
				{
					item: "dock-swap",
					from: { kind: "dock", slotIndex: 0 },
					to: { kind: "page", pageIndex: 0, slotIndex: 0 },
				},
			],
		};

		expect(originalSlotMotionStrategy.plan(batch, { columns: 3 })).toEqual({
			motions: new Map([
				["dock-reorder", { path: "direct", phase: "reorder" }],
				["dock-swap", { path: "direct", phase: "reorder" }],
			]),
		});
	});

	it("classifies inline, row-wrap and page-wrap rendering paths", () => {
		const batch: SlotTransitionBatch<string> = {
			direction: "toward-start",
			transitions: [
				{
					item: "inline",
					from: { kind: "page", pageIndex: 0, slotIndex: 1 },
					to: { kind: "page", pageIndex: 0, slotIndex: 0 },
				},
				{
					item: "row-wrap",
					from: { kind: "page", pageIndex: 0, slotIndex: 3 },
					to: { kind: "page", pageIndex: 0, slotIndex: 2 },
				},
				{
					item: "page-wrap",
					from: { kind: "page", pageIndex: 1, slotIndex: 0 },
					to: { kind: "page", pageIndex: 0, slotIndex: 8 },
				},
			],
		};

		expect(
			Object.fromEntries(
				[...originalSlotMotionStrategy.plan(batch, { columns: 3 }).motions].map(
					([item, motion]) => [item, motion.path],
				),
			),
		).toEqual({ inline: "inline", "row-wrap": "row-wrap", "page-wrap": "page-wrap" });
	});
});
