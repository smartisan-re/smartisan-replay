import { describe, expect, it } from "vitest";
import { DEFAULT_DESKTOP_LAYOUT, DESIGN_HEIGHT } from "../layout/design";
import { isPointInTrashReaction, trashVerticalTrack } from "./trashGeometry";

const geometry = DEFAULT_DESKTOP_LAYOUT.mode.trash;

describe("trash geometry", () => {
	it("anchors the complete appear/float track to the physical viewport bottom", () => {
		expect(trashVerticalTrack(geometry)).toEqual({
			hiddenY: DESIGN_HEIGHT + geometry.height / 2,
			displayY: DESIGN_HEIGHT + geometry.height / 2 - geometry.displayHeight,
			floatY: DESIGN_HEIGHT + geometry.height / 2 - geometry.displayHeight - geometry.floatUpHeight,
		});
		expect(
			trashVerticalTrack(geometry).hiddenY -
				trashVerticalTrack(geometry, DEFAULT_DESKTOP_LAYOUT.dockBottom).hiddenY,
		).toBe(90);
	});

	it("uses the physical viewport for the active 220 × 400 reaction region", () => {
		expect(isPointInTrashReaction({ x: 540, y: DESIGN_HEIGHT - 400 }, 540, geometry)).toBe(true);
		expect(isPointInTrashReaction({ x: 540, y: DESIGN_HEIGHT - 401 }, 540, geometry)).toBe(false);
		expect(isPointInTrashReaction({ x: 429, y: DESIGN_HEIGHT }, 540, geometry)).toBe(false);
		expect(isPointInTrashReaction({ x: 430, y: DESIGN_HEIGHT }, 540, geometry)).toBe(true);
	});
});
