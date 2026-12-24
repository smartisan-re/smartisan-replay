import { describe, expect, it, vi } from "vitest";
import { History } from "./History";
import type { TileDocument } from "./TileDocument";

describe("history", () => {
	it("records a completed transaction even when it changes no pixels", () => {
		const apply = vi.fn();
		const onChange = vi.fn();
		const document = { apply } as unknown as TileDocument;
		const history = new History(document, onChange);

		history.push([]);
		expect(onChange).toHaveBeenLastCalledWith(true, false);

		history.undo();
		expect(apply).toHaveBeenNthCalledWith(1, [], "before");
		expect(onChange).toHaveBeenLastCalledWith(false, true);

		history.redo();
		expect(apply).toHaveBeenNthCalledWith(2, [], "after");
		expect(onChange).toHaveBeenLastCalledWith(true, false);
	});
});
