import { afterEach, describe, expect, it } from "vitest";
import { unlockDurationMs } from "../animation/unlock";
import { DESIGN_WIDTH, LAUNCHER_GRID_MODES } from "../layout/design";
import { applyEdgeResistance, createLauncherActor, resolveTargetPage } from "./pager";

const actors: ReturnType<typeof createLauncherActor>[] = [];

afterEach(() => {
	for (const actor of actors.splice(0)) actor.stop();
});

describe("launcher parallel state", () => {
	it("preserves each grid mode's final unlock frame when intro completes", () => {
		for (const mode of LAUNCHER_GRID_MODES) {
			const actor = createLauncherActor(2);
			actors.push(actor);
			actor.start();
			const durationMs = unlockDurationMs(mode);
			actor.send({ type: "INTRO_FRAME", elapsedMs: durationMs });
			actor.send({ type: "INTRO_FINISHED" });

			expect(actor.getSnapshot().matches({ intro: "complete" })).toBe(true);
			expect(actor.getSnapshot().context.introElapsedMs).toBe(durationMs);
		}
	});

	it("tracks paging while the unlock animation is still playing", () => {
		const actor = createLauncherActor(2);
		actors.push(actor);
		actor.start();
		actor.send({ type: "INTRO_FRAME", elapsedMs: 500 });
		actor.send({ type: "POINTER_DOWN", x: 800, time: 500, currentOffset: 0 });
		actor.send({ type: "POINTER_MOVE", x: 430, time: 600, dragging: true });

		const snapshot = actor.getSnapshot();
		expect(snapshot.matches({ intro: "playing", pager: "tracking" })).toBe(true);
		expect(snapshot.context.introElapsedMs).toBe(500);
		expect(snapshot.context.pageOffset).toBe(-370);

		actor.send({ type: "POINTER_UP", x: 430, time: 610, dragging: true });
		expect(actor.getSnapshot().context.targetPage).toBe(1);
		expect(actor.getSnapshot().matches({ intro: "playing", pager: "settling" })).toBe(true);
	});

	it("can hand control from paging to a long-press drag", () => {
		const actor = createLauncherActor(2);
		actors.push(actor);
		actor.start();
		actor.send({ type: "POINTER_DOWN", x: 500, time: 0, currentOffset: 0 });
		actor.send({ type: "POINTER_ABORT" });

		expect(actor.getSnapshot().matches({ pager: "idle" })).toBe(true);
		expect(actor.getSnapshot().context.pageOffset).toBe(0);
	});

	it("does not fling when a fast candidate never became a horizontal page drag", () => {
		const actor = createLauncherActor(2);
		actors.push(actor);
		actor.start();
		actor.send({ type: "POINTER_DOWN", x: 500, time: 0, currentOffset: 0 });
		actor.send({ type: "POINTER_MOVE", x: 480, time: 5, dragging: false });
		actor.send({ type: "POINTER_UP", x: 480, time: 10, dragging: false });

		expect(actor.getSnapshot().context.targetPage).toBe(0);
	});

	it("only applies the incremental move that crosses into horizontal paging", () => {
		const actor = createLauncherActor(2);
		actors.push(actor);
		actor.start();
		actor.send({ type: "POINTER_DOWN", x: 500, time: 0, currentOffset: 0 });
		actor.send({ type: "POINTER_MOVE", x: 480, time: 5, dragging: false });
		actor.send({ type: "POINTER_MOVE", x: 475, time: 10, dragging: true });

		expect(actor.getSnapshot().context).toMatchObject({
			pageOffset: -5,
			rawPageOffset: -5,
		});
	});

	it("lets an icon drag drive page frames without entering pointer tracking", () => {
		const actor = createLauncherActor(2);
		actors.push(actor);
		actor.start();
		actor.send({ type: "DRAG_PAGE_FRAME", offset: -540 });
		expect(actor.getSnapshot().context.pageOffset).toBe(-540);
		actor.send({ type: "DRAG_PAGE_DONE", pageIndex: 1 });
		expect(actor.getSnapshot().context.pageIndex).toBe(1);
		expect(actor.getSnapshot().context.pageOffset).toBe(-DESIGN_WIDTH);
	});

	it("commits drag-driven pages with the actor's resolved device stride", () => {
		const actor = createLauncherActor(2, 720);
		actors.push(actor);
		actor.start();
		actor.send({ type: "DRAG_PAGE_DONE", pageIndex: 1 });

		expect(actor.getSnapshot().context).toMatchObject({
			pageIndex: 1,
			pageOffset: -720,
		});
	});

	it("lets a new gesture safely take over an in-flight settle", () => {
		const actor = createLauncherActor(3);
		actors.push(actor);
		actor.start();
		actor.send({ type: "POINTER_DOWN", x: 900, time: 0, currentOffset: 0 });
		actor.send({ type: "POINTER_MOVE", x: 400, time: 200, dragging: true });
		actor.send({ type: "POINTER_UP", x: 400, time: 210, dragging: true });
		actor.send({ type: "SETTLE_FRAME", offset: -700 });

		actor.send({ type: "POINTER_DOWN", x: 500, time: 250, currentOffset: -700 });
		actor.send({ type: "POINTER_UP", x: 500, time: 260, dragging: false });

		expect(actor.getSnapshot().matches({ pager: "settling" })).toBe(true);
		expect(actor.getSnapshot().context.targetPage).toBe(1);
	});

	it("clamps the current page when the dynamic page count shrinks", () => {
		const actor = createLauncherActor(3);
		actors.push(actor);
		actor.start();
		actor.send({ type: "DRAG_PAGE_DONE", pageIndex: 2 });
		actor.send({ type: "SET_PAGE_COUNT", pageCount: 2 });

		expect(actor.getSnapshot().context).toMatchObject({
			pageCount: 2,
			pageIndex: 1,
			targetPage: 1,
			pageOffset: -DESIGN_WIDTH,
		});
	});

	it("keeps the current page stable when a drag-only trailing page is appended", () => {
		const actor = createLauncherActor(2);
		actors.push(actor);
		actor.start();
		actor.send({ type: "DRAG_PAGE_DONE", pageIndex: 1 });
		actor.send({ type: "SET_PAGE_COUNT", pageCount: 3 });

		expect(actor.getSnapshot().context).toMatchObject({
			pageCount: 3,
			pageIndex: 1,
			targetPage: 1,
			pageOffset: -DESIGN_WIDTH,
		});
	});

	it("always keeps at least one page", () => {
		const actor = createLauncherActor(2);
		actors.push(actor);
		actor.start();
		actor.send({ type: "SET_PAGE_COUNT", pageCount: 0 });
		expect(actor.getSnapshot().context.pageCount).toBe(1);
	});

	it("can explicitly preserve the content page while empty pages are compacted", () => {
		const actor = createLauncherActor(4);
		actors.push(actor);
		actor.start();
		actor.send({ type: "DRAG_PAGE_DONE", pageIndex: 3 });
		actor.send({ type: "SET_PAGE_COUNT", pageCount: 2, pageIndex: 1 });
		expect(actor.getSnapshot().context).toMatchObject({
			pageCount: 2,
			pageIndex: 1,
			pageOffset: -DESIGN_WIDTH,
		});
	});
});

describe("pager math", () => {
	it("applies resistance beyond the first and last page", () => {
		expect(applyEdgeResistance(100, 2)).toBeCloseTo(88.092);
		expect(applyEdgeResistance(-DESIGN_WIDTH - 100, 2)).toBeCloseTo(-DESIGN_WIDTH - 88.092);
	});

	it("rounds low-speed releases and lets a fling advance one page", () => {
		expect(resolveTargetPage(-DESIGN_WIDTH * 0.49, -100, 2)).toBe(0);
		expect(resolveTargetPage(-DESIGN_WIDTH * 0.51, -100, 2)).toBe(1);
		expect(resolveTargetPage(-120, -1001, 2)).toBe(1);
		expect(resolveTargetPage(-DESIGN_WIDTH + 120, 1001, 2)).toBe(0);
	});

	it("uses absolute page position without double-counting drag distance", () => {
		expect(resolveTargetPage(-700, -100, 4)).toBe(1);
		expect(resolveTargetPage(-1460, 100, 4)).toBe(1);
	});
});
