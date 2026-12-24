import { describe, expect, it } from "vitest";
import { backgroundPatternMetrics } from "./Background";
import { BOARD_SIZE } from "./model";

describe("original paper background metrics", () => {
	it("uses the 240 DPI document density independently of viewport scale", () => {
		expect(backgroundPatternMetrics("line")).toMatchObject({ spacing: 25.5, markSize: 1.5 });
		expect(backgroundPatternMetrics("dot")).toMatchObject({ spacing: 24, markSize: 3 });

		const note = backgroundPatternMetrics("note");
		expect(note).toMatchObject({ spacing: 54, markSize: 1.5 });
		expect(Math.floor(BOARD_SIZE / note.spacing)).toBe(56);
	});
});
