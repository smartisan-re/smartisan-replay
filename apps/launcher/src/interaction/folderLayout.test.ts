import { describe, expect, it } from "vitest";
import {
	commitFolderLayout,
	createFolderLayout,
	ensureFolderTrailingPage,
	folderPageItems,
	readFolderLayout,
	trimFolderTrailingPages,
} from "./folderLayout";
import { movePageSlot, pageDropLocation } from "./slots";

describe("fixed folder page topology", () => {
	it("keeps page boundaries when an item moves into a temporary empty page", () => {
		const items = Array.from({ length: 12 }, (_, index) => index);
		const initial = createFolderLayout(items, 9);
		const withTrailingPage = ensureFolderTrailingPage(initial, 9, {
			kind: "page",
			pageIndex: 0,
			slotIndex: 4,
		});
		const target = pageDropLocation(
			withTrailingPage,
			2,
			8,
			{ kind: "page", pageIndex: 0, slotIndex: 4 },
			9,
		);
		const moved = movePageSlot(
			withTrailingPage,
			{ kind: "page", pageIndex: 0, slotIndex: 4 },
			target,
			9,
		);
		const committed = commitFolderLayout(
			new Map(),
			"tools-folder",
			trimFolderTrailingPages(moved.pages),
		);
		const reopened = readFolderLayout(committed, "tools-folder", items, 9);

		expect(target).toEqual({ kind: "page", pageIndex: 2, slotIndex: 0 });
		expect(folderPageItems(reopened, 0)).toEqual([0, 1, 2, 3, 5, 6, 7, 8]);
		expect(folderPageItems(reopened, 1)).toEqual([9, 10, 11]);
		expect(folderPageItems(reopened, 2)).toEqual([4]);
	});

	it("removes an unused temporary page after the drag", () => {
		const initial = createFolderLayout(["a", "b", "c"], 9);
		const withTrailingPage = ensureFolderTrailingPage(initial, 9, {
			kind: "page",
			pageIndex: 0,
			slotIndex: 1,
		});

		expect(withTrailingPage).toHaveLength(2);
		expect(trimFolderTrailingPages(withTrailingPage)).toEqual(initial);
	});

	it("does not create another page for the only item on the last page", () => {
		const initial = createFolderLayout(
			Array.from({ length: 10 }, (_, index) => index),
			9,
		);

		expect(
			ensureFolderTrailingPage(initial, 9, {
				kind: "page",
				pageIndex: 1,
				slotIndex: 0,
			}),
		).toEqual(initial);
	});

	it("returns defensive copies from the committed runtime layout", () => {
		const initial = createFolderLayout(["a", "b", "c"], 9);
		const committed = commitFolderLayout(new Map(), "folder", initial);
		const firstRead = readFolderLayout(committed, "folder", [], 9);
		firstRead[0]![0] = "changed";

		expect(readFolderLayout(committed, "folder", [], 9)[0]?.[0]).toBe("a");
	});
});
