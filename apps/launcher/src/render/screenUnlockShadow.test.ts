import { describe, expect, it } from "vitest";
import { screenUnlockShadowEdges } from "./screenUnlockShadow";

describe("screen unlock Cell inner-shadow geometry", () => {
	it("derives each edge width only from a higher adjacent Cell Z", () => {
		const depths = [0, 60, 0, 30, 0, 90, 0, 120, 0];

		expect(screenUnlockShadowEdges(depths, 4, 3, 100)).toEqual({
			horizontal: [0, 0.1, 0.7, 1],
			vertical: [0, 0.2, 0.6, 1],
		});
	});

	it("collapses edges for equal, lower, and missing neighbours", () => {
		const depths = [50, 50, 30, 20, 10, 0, -10, -20, -30];

		expect(screenUnlockShadowEdges(depths, 0, 3, 100)).toEqual({
			horizontal: [0, 0, 1, 1],
			vertical: [0, 0, 1, 1],
		});
	});
});
