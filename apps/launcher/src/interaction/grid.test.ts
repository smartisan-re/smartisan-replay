import { describe, expect, it } from "vitest";
import {
	DESIGN_HEIGHT,
	DEFAULT_DESKTOP_LAYOUT,
	FOLDER_PAGE_CLIP,
	cellCenter,
	dockCellCenter,
	folderCellCenter,
} from "../layout/design";
import {
	GESTURE_SLOP,
	applyDragGrabOffset,
	distanceBetween,
	dragGrabOffset,
	edgePageDirection,
	folderEdgePageDirection,
	isHorizontalGesture,
	pointToCellIndex,
	pointToDockIndex,
	pointToFolderCellIndex,
	reorderItem,
	trashPlacementForDockDrag,
} from "./grid";

describe("launcher hit testing", () => {
	it("maps every cell center back to its slot", () => {
		for (let index = 0; index < DEFAULT_DESKTOP_LAYOUT.mode.capacity; index++) {
			expect(
				pointToCellIndex(DEFAULT_DESKTOP_LAYOUT, cellCenter(DEFAULT_DESKTOP_LAYOUT, index)),
			).toBe(index);
		}
	});

	it("keeps page and dock hit regions separate", () => {
		expect(
			pointToCellIndex(DEFAULT_DESKTOP_LAYOUT, {
				x: 540,
				y: DEFAULT_DESKTOP_LAYOUT.dockTop + 1,
			}),
		).toBeUndefined();
		for (let index = 0; index < 3; index++) {
			expect(
				pointToDockIndex(
					DEFAULT_DESKTOP_LAYOUT,
					dockCellCenter(DEFAULT_DESKTOP_LAYOUT, index, 3),
					3,
				),
			).toBe(index);
		}
	});

	it("maps only the clipped folder bookcase grid to its nine slots", () => {
		for (let index = 0; index < 9; index++) {
			expect(pointToFolderCellIndex(folderCellCenter(index))).toBe(index);
		}
		expect(
			pointToFolderCellIndex({ x: FOLDER_PAGE_CLIP.x - 1, y: FOLDER_PAGE_CLIP.y }),
		).toBeUndefined();
		expect(
			pointToFolderCellIndex({
				x: FOLDER_PAGE_CLIP.x,
				y: FOLDER_PAGE_CLIP.y + FOLDER_PAGE_CLIP.height,
			}),
		).toBeUndefined();
	});
});

describe("gesture arbitration", () => {
	it("preserves the point where a brick was grabbed", () => {
		const center = { x: 540, y: 774 };
		const pointer = { x: 610, y: 690 };
		const offset = dragGrabOffset(center, pointer);

		expect(offset).toEqual({ x: -70, y: 84 });
		expect(applyDragGrabOffset(pointer, offset)).toEqual(center);
		expect(applyDragGrabOffset({ x: 700, y: 800 }, offset)).toEqual({ x: 630, y: 884 });
	});

	it("hands a deliberate horizontal move to the pager", () => {
		const start = { x: 500, y: 500 };
		expect(isHorizontalGesture(start, { x: 500 - GESTURE_SLOP - 1, y: 505 })).toBe(true);
		expect(isHorizontalGesture(start, { x: 525, y: 530 })).toBe(true);
		expect(isHorizontalGesture(start, { x: 490, y: 500 + GESTURE_SLOP + 1 })).toBe(false);
		expect(distanceBetween(start, { x: 503, y: 504 })).toBe(5);
	});

	it("only requests an available page from the page grid edges", () => {
		expect(edgePageDirection({ x: 4, y: 900 }, 1, 2)).toBe(-1);
		expect(edgePageDirection({ x: 1076, y: 900 }, 0, 2)).toBe(1);
		expect(edgePageDirection({ x: 51, y: 900 }, 1, 2)).toBeUndefined();
		expect(edgePageDirection({ x: 1029, y: 900 }, 0, 2)).toBeUndefined();
		expect(edgePageDirection({ x: 4, y: 900 }, 0, 2)).toBeUndefined();
		expect(edgePageDirection({ x: 1076, y: DESIGN_HEIGHT - 2 }, 0, 2)).toBe(1);
	});

	it("uses the same outer 50px edge zone for folder drag paging", () => {
		const middleY = FOLDER_PAGE_CLIP.y + FOLDER_PAGE_CLIP.height / 2;
		expect(folderEdgePageDirection({ x: 49, y: middleY }, 1, 2)).toBe(-1);
		expect(folderEdgePageDirection({ x: 1050, y: middleY }, 0, 2)).toBe(1);
		expect(folderEdgePageDirection({ x: 540, y: middleY }, 0, 2)).toBeUndefined();
		expect(folderEdgePageDirection({ x: 49, y: FOLDER_PAGE_CLIP.y - 1 }, 1, 2)).toBe(-1);
	});
});

describe("grid reorder", () => {
	it("moves an item and closes the vacated slot", () => {
		expect(reorderItem(["a", "b", "c", "d"], 1, 3)).toEqual(["a", "c", "d", "b"]);
		expect(reorderItem(["a", "b", "c", "d"], 3, 1)).toEqual(["a", "d", "b", "c"]);
	});
});

describe("dock trash placement", () => {
	it("puts the trash opposite an end dock item", () => {
		expect(trashPlacementForDockDrag(0, 3)).toBe("right");
		expect(trashPlacementForDockDrag(2, 3)).toBe("left");
		expect(trashPlacementForDockDrag(1, 3)).toBeUndefined();
		expect(trashPlacementForDockDrag(0, 1)).toBe("center");
	});
});
