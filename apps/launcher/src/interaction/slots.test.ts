import { describe, expect, it } from "vitest";
import type { LauncherFolder, LauncherItem } from "../domain/apps";
import {
	createPageSlots,
	createPagedSlots,
	flattenPageSlots,
	movePageSlot,
	moveSlot,
} from "./slots";

const collections = () => ({
	pages: [createPageSlots(["a", "b", "c"], 3), createPageSlots(["d", "e", "f"], 3)],
	dock: ["x", "y", "z"],
});

describe("launcher slot movement", () => {
	it("uses the same dense page movement for fixed folder contents", () => {
		const children = Array.from({ length: 12 }, (_, index) => `child-${index}`);
		const pages = createPagedSlots(children, 9);
		const withinPage = movePageSlot(
			pages,
			{ kind: "page", pageIndex: 0, slotIndex: 0 },
			{ kind: "page", pageIndex: 0, slotIndex: 4 },
			9,
		);
		const acrossPages = movePageSlot(
			withinPage.pages,
			withinPage.location,
			{ kind: "page", pageIndex: 1, slotIndex: 2 },
			9,
		);

		expect(acrossPages.pages[0]).toHaveLength(9);
		expect(acrossPages.pages[1]).toHaveLength(9);
		expect(acrossPages.location).toEqual({ kind: "page", pageIndex: 1, slotIndex: 2 });
		expect(flattenPageSlots(acrossPages.pages)).toHaveLength(children.length);
		expect(new Set(flattenPageSlots(acrossPages.pages))).toEqual(new Set(children));
		expect(acrossPages.pages[1]?.[2]).toBe("child-0");
	});

	it("reorders within a full page", () => {
		const result = moveSlot(
			collections(),
			{ kind: "page", pageIndex: 0, slotIndex: 0 },
			{ kind: "page", pageIndex: 0, slotIndex: 2 },
			3,
		);
		expect(result.pages).toEqual([
			["b", "c", "a"],
			["d", "e", "f"],
		]);
		expect(result.transitionBatch).toEqual({
			direction: "toward-start",
			transitions: [
				{
					item: "b",
					from: { kind: "page", pageIndex: 0, slotIndex: 1 },
					to: { kind: "page", pageIndex: 0, slotIndex: 0 },
				},
				{
					item: "c",
					from: { kind: "page", pageIndex: 0, slotIndex: 2 },
					to: { kind: "page", pageIndex: 0, slotIndex: 1 },
				},
				{
					item: "a",
					from: { kind: "page", pageIndex: 0, slotIndex: 0 },
					to: { kind: "page", pageIndex: 0, slotIndex: 2 },
				},
			],
		});
	});

	it("reorders a fixed folder as one desktop item without mutating its children", () => {
		const folder: LauncherFolder = {
			kind: "folder",
			id: "tools-folder",
			name: "工具",
			children: [{ id: "calculator", name: "计算器", iconUrl: "calculator.png" }],
		};
		const app = { id: "calendar", name: "日历", iconUrl: "calendar.png" };
		const result = moveSlot<LauncherItem>(
			{ pages: [createPageSlots([folder, app], 3)], dock: [] },
			{ kind: "page", pageIndex: 0, slotIndex: 0 },
			{ kind: "page", pageIndex: 0, slotIndex: 1 },
			3,
		);

		expect(result.pages[0]).toEqual([app, folder, undefined]);
		expect(result.pages[0]?.[1]).toBe(folder);
		expect(folder.children).toEqual([
			{ id: "calculator", name: "计算器", iconUrl: "calculator.png" },
		]);
	});

	it("keeps the visual slots but only fills an empty page from its first slot", () => {
		const result = moveSlot(
			{ pages: [createPageSlots(["a", "b"], 3), createPageSlots([], 3)], dock: [] },
			{ kind: "page", pageIndex: 0, slotIndex: 1 },
			{ kind: "page", pageIndex: 1, slotIndex: 2 },
			3,
		);
		expect(result.pages).toEqual([
			["a", undefined, undefined],
			["b", undefined, undefined],
		]);
		expect(result.location).toEqual({ kind: "page", pageIndex: 1, slotIndex: 0 });
	});

	it("collapses any empty trailing target to the first available page slot", () => {
		const result = moveSlot(
			{ pages: [createPageSlots(["a"], 3), createPageSlots(["b"], 3)], dock: [] },
			{ kind: "page", pageIndex: 0, slotIndex: 0 },
			{ kind: "page", pageIndex: 1, slotIndex: 2 },
			3,
		);
		expect(result.pages[1]).toEqual(["b", "a", undefined]);
		expect(result.location).toEqual({ kind: "page", pageIndex: 1, slotIndex: 1 });
	});

	it("puts a dock item into slot zero on an empty page", () => {
		const result = moveSlot(
			{ pages: [createPageSlots([], 3)], dock: ["x", "y"] },
			{ kind: "dock", slotIndex: 0 },
			{ kind: "page", pageIndex: 0, slotIndex: 2 },
			3,
		);
		expect(result.pages[0]).toEqual(["x", undefined, undefined]);
		expect(result.dock).toEqual(["y"]);
		expect(result.location).toEqual({ kind: "page", pageIndex: 0, slotIndex: 0 });
	});

	it("returns a dock drag to its vacant dock slot without exporting another dock item", () => {
		const movedToPage = moveSlot(
			{ pages: [createPageSlots([], 3)], dock: ["x", "y", "z"] },
			{ kind: "dock", slotIndex: 1 },
			{ kind: "page", pageIndex: 0, slotIndex: 2 },
			3,
			3,
		);
		const returnedToDock = moveSlot(
			movedToPage,
			movedToPage.location,
			{ kind: "dock", slotIndex: 1 },
			3,
			3,
		);
		expect(returnedToDock.pages[0]).toEqual([undefined, undefined, undefined]);
		expect(returnedToDock.dock).toEqual(["x", "y", "z"]);
		expect(returnedToDock.location).toEqual({ kind: "dock", slotIndex: 1 });
	});

	it("moves across pages as one ordered batch in the dragged direction", () => {
		const result = moveSlot(
			collections(),
			{ kind: "page", pageIndex: 0, slotIndex: 1 },
			{ kind: "page", pageIndex: 1, slotIndex: 1 },
			3,
		);
		expect(result.pages).toEqual([
			["a", "c", "d"],
			["e", "b", "f"],
		]);
		expect(result.transitionBatch.direction).toBe("toward-start");
		expect(result.transitionBatch.transitions.map(({ item }) => item)).toEqual([
			"c",
			"d",
			"e",
			"b",
		]);
	});

	it("keeps one reverse batch when moving backward across full pages", () => {
		const result = moveSlot(
			collections(),
			{ kind: "page", pageIndex: 1, slotIndex: 1 },
			{ kind: "page", pageIndex: 0, slotIndex: 1 },
			3,
		);
		expect(result.pages).toEqual([
			["a", "e", "b"],
			["c", "d", "f"],
		]);
		expect(result.transitionBatch.direction).toBe("toward-end");
		expect(result.transitionBatch.transitions.map(({ item }) => item)).toEqual([
			"d",
			"c",
			"b",
			"e",
		]);
	});

	it("swaps a page item with a full dock", () => {
		const intoDock = moveSlot(
			collections(),
			{ kind: "page", pageIndex: 0, slotIndex: 1 },
			{ kind: "dock", slotIndex: 2 },
			3,
		);
		expect(intoDock.pages[0]).toEqual(["a", "z", "c"]);
		expect(intoDock.dock).toEqual(["x", "y", "b"]);

		const backToPage = moveSlot(
			intoDock,
			{ kind: "dock", slotIndex: 2 },
			{ kind: "page", pageIndex: 1, slotIndex: 0 },
			3,
		);
		expect(backToPage.pages[1]).toEqual(["b", "e", "f"]);
		expect(backToPage.dock).toEqual(["x", "y", "d"]);
	});

	it("reorders dock items", () => {
		const result = moveSlot(
			collections(),
			{ kind: "dock", slotIndex: 0 },
			{ kind: "dock", slotIndex: 2 },
			3,
		);
		expect(result.dock).toEqual(["y", "z", "x"]);
		expect(result.transitionBatch.direction).toBe("toward-start");
		expect(result.transitionBatch.transitions.map(({ item }) => item)).toEqual(["y", "z", "x"]);
	});

	it("rejects duplicate identities instead of silently dropping a transition", () => {
		expect(() =>
			moveSlot(
				{ pages: [createPageSlots(["duplicate", "duplicate"], 3)], dock: [] },
				{ kind: "page", pageIndex: 0, slotIndex: 0 },
				{ kind: "page", pageIndex: 0, slotIndex: 1 },
				3,
			),
		).toThrow("Launcher slot items must have unique identities");
	});
});
