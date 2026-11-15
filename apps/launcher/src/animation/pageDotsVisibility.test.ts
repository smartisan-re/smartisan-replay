import { describe, expect, it } from "vitest";
import {
	ORIGINAL_PAGE_DOTS_VISIBILITY,
	beginPageDotsVisibility,
	samplePageDotsVisibility,
} from "./pageDotsVisibility";

describe("original page-dots visibility timeline", () => {
	it("fades the complete pager in over 100 ms from its current alpha", () => {
		const run = beginPageDotsVisibility(0.25, "appearing");
		expect(samplePageDotsVisibility(run, 0)).toEqual({ alpha: 0.25, complete: false });
		expect(samplePageDotsVisibility(run, 50).alpha).toBeGreaterThan(0.25);
		expect(samplePageDotsVisibility(run, 100)).toEqual({ alpha: 1, complete: true });
	});

	it("waits for dot rise and the one-second linger before fading for one second", () => {
		const run = beginPageDotsVisibility(1, "retiring");
		const fadeStart =
			ORIGINAL_PAGE_DOTS_VISIBILITY.dotDepthDurationMs +
			ORIGINAL_PAGE_DOTS_VISIBILITY.lingerDurationMs;
		expect(samplePageDotsVisibility(run, fadeStart - 1)).toEqual({
			alpha: 1,
			complete: false,
		});
		expect(samplePageDotsVisibility(run, fadeStart + 500).alpha).toBeLessThan(1);
		expect(
			samplePageDotsVisibility(run, fadeStart + ORIGINAL_PAGE_DOTS_VISIBILITY.disappearDurationMs),
		).toEqual({ alpha: 0, complete: true });
	});
});
