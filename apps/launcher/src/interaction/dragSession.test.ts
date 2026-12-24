import { describe, expect, it } from "vitest";
import {
	pendingDockSwap,
	planDragTarget,
	prepareDragLanding,
	setDragSurface,
	startDragSession,
	updateDragLocation,
} from "./dragSession";
import { createPageSlots, moveSlot } from "./slots";

const page = (pageIndex: number, slotIndex: number) =>
	({ kind: "page", pageIndex, slotIndex }) as const;
const dock = (slotIndex: number) => ({ kind: "dock", slotIndex }) as const;

describe("drag session", () => {
	it("starts a page drag with one synchronized source placeholder", () => {
		const session = startDragSession(page(0, 2));
		expect(session.visual).toEqual({
			placeholder: page(0, 2),
			showDraggedBrick: true,
			dockReplacement: undefined,
		});
	});

	it("starts a dock drag without a brick or page placeholder", () => {
		expect(startDragSession(dock(1)).visual).toEqual({
			placeholder: undefined,
			showDraggedBrick: false,
			dockReplacement: undefined,
		});
	});

	it("plans an ordinary page move and keeps its visuals together", () => {
		const target = page(1, 0);
		const plan = planDragTarget(startDragSession(page(0, 2)), target, 3, 3);
		expect(plan.moveTo).toEqual(target);
		expect(plan.session.visual).toEqual({
			placeholder: target,
			showDraggedBrick: true,
			dockReplacement: undefined,
		});
	});

	it("previews a full-dock replacement without mutating the board", () => {
		const source = page(0, 2);
		const plan = planDragTarget(startDragSession(source), dock(1), 3, 3);
		expect(plan.moveTo).toBeUndefined();
		expect(plan.session.visual).toEqual({
			placeholder: source,
			showDraggedBrick: false,
			dockReplacement: 1,
		});
		expect(pendingDockSwap(plan.session)).toEqual({
			target: dock(1),
			displacedLanding: source,
		});
	});

	it("cancels a dock replacement atomically when the pointer returns to a page", () => {
		const preview = planDragTarget(startDragSession(page(0, 2)), dock(1), 3, 3).session;
		const target = page(0, 1);
		const plan = planDragTarget(preview, target, 3, 3);
		expect(plan.moveTo).toEqual(target);
		expect(plan.session.visual).toEqual({
			placeholder: target,
			showDraggedBrick: true,
			dockReplacement: undefined,
		});
	});

	it("moves immediately into a dock vacancy instead of previewing a swap", () => {
		const plan = planDragTarget(startDragSession(page(0, 0)), dock(2), 2, 3);
		expect(plan.moveTo).toEqual(dock(2));
		expect(plan.session.visual).toEqual({
			placeholder: undefined,
			showDraggedBrick: false,
			dockReplacement: undefined,
		});
	});

	it("keeps the last page placeholder and restores its brick outside every target", () => {
		const preview = planDragTarget(startDragSession(page(0, 0)), dock(0), 3, 3).session;
		const plan = planDragTarget(preview, undefined, 3, 3);
		expect(plan.moveTo).toBeUndefined();
		expect(plan.session.visual).toEqual({
			placeholder: page(0, 0),
			showDraggedBrick: true,
			dockReplacement: undefined,
		});
	});

	it("hides only the dragged brick over a non-slot bottom or trash region", () => {
		const preview = planDragTarget(startDragSession(page(1, 2)), dock(1), 3, 3).session;
		expect(setDragSurface(preview, "bottom").visual).toEqual({
			placeholder: page(1, 2),
			showDraggedBrick: false,
			dockReplacement: undefined,
		});
	});

	it("gives a returning page cell exclusive ownership of its landing brick", () => {
		const outsideTarget = setDragSurface(startDragSession(page(0, 2)), "bottom");
		expect(prepareDragLanding(outsideTarget).visual).toEqual({
			placeholder: page(0, 2),
			showDraggedBrick: true,
			dockReplacement: undefined,
		});
	});

	it("updates the committed location without disturbing its visual transaction", () => {
		const plan = planDragTarget(startDragSession(dock(0)), page(1, 0), 2, 3);
		const moved = updateDragLocation(plan.session, page(1, 0));
		expect(moved.location).toEqual(page(1, 0));
		expect(moved.visual).toEqual(plan.session.visual);
	});

	it("keeps a full-dock swap read-only until drop, then commits both sides", () => {
		const source = page(0, 1);
		const preview = planDragTarget(startDragSession(source), dock(2), 3, 3).session;
		const board = {
			pages: [createPageSlots(["page-a", "dragged", "page-c"], 3)],
			dock: ["dock-a", "dock-b", "replaced"],
		};

		expect(board.pages[0]).toEqual(["page-a", "dragged", "page-c"]);
		expect(board.dock).toEqual(["dock-a", "dock-b", "replaced"]);

		const swap = pendingDockSwap(preview);
		expect(swap).toEqual({ target: dock(2), displacedLanding: source });
		const committed = moveSlot(board, source, swap!.target, 3, 3);
		expect(committed.pages[0]).toEqual(["page-a", "replaced", "page-c"]);
		expect(committed.dock).toEqual(["dock-a", "dock-b", "dragged"]);
	});
});
