import { describe, expect, it } from "vitest";
import type { LauncherApp, LauncherItem } from "../domain/apps";
import { removeSlot } from "./items";
import { createPageSlots } from "./slots";

const app = (id: string): LauncherApp => ({ id, name: id, iconUrl: `${id}.png` });
const collections = () => ({
	pages: [
		createPageSlots<LauncherItem>([app("a"), app("b"), app("c")], 3),
		createPageSlots<LauncherItem>([app("d"), app("e")], 3),
	],
	dock: [app("x"), app("y")] as LauncherItem[],
});

describe("launcher item operations", () => {
	it("removes an item while keeping page items continuous", () => {
		const result = removeSlot(collections(), { kind: "page", pageIndex: 0, slotIndex: 1 });
		expect(result.pages[0]?.map((item) => item?.id)).toEqual(["a", "c", undefined]);
		expect(result.transitionBatch).toEqual({
			direction: "toward-start",
			transitions: [
				{
					item: expect.objectContaining({ id: "c" }),
					from: { kind: "page", pageIndex: 0, slotIndex: 2 },
					to: { kind: "page", pageIndex: 0, slotIndex: 1 },
				},
			],
		});
	});
});
