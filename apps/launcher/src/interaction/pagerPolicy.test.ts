import { describe, expect, it } from "vitest";
import {
	advanceOriginalPager,
	appendPagerSample,
	applyOriginalEdgeResistance,
	originalHorizontalVelocity,
	resolveOriginalTargetPage,
} from "./pagerPolicy";

describe("original pager policy", () => {
	it("keeps the latest twenty pointer samples", () => {
		let samples: { x: number; time: number }[] = [];
		for (let index = 0; index < 25; index++) {
			samples = appendPagerSample(samples, { x: index, time: index * 10 });
		}
		expect(samples).toHaveLength(20);
		expect(samples[0]).toEqual({ x: 5, time: 50 });
	});

	it("samples candidates without applying them and then advances by the adjacent delta", () => {
		const candidate = advanceOriginalPager(
			0,
			[{ x: 500, time: 0 }],
			{ x: 480, time: 5 },
			false,
			2,
			1080,
		);
		const paging = advanceOriginalPager(
			candidate.rawOffset,
			candidate.pointerSamples,
			{ x: 475, time: 10 },
			true,
			2,
			1080,
		);

		expect(candidate.pageOffset).toBe(0);
		expect(paging.pageOffset).toBe(-5);
		expect(paging.rawOffset).toBe(-5);
	});

	it("uses the weighted multi-sample velocity instead of the final event pair", () => {
		const samples = [
			{ x: 0, time: 0 },
			{ x: 20, time: 20 },
			{ x: 60, time: 40 },
			{ x: 61, time: 60 },
		];
		const velocity = originalHorizontalVelocity(samples);
		expect(velocity).toBeGreaterThan(900);
		expect(velocity).toBeLessThan(1100);
	});

	it("discards samples whose original age weight has expired", () => {
		const samples = [
			{ x: 0, time: 0 },
			{ x: 1000, time: 100 },
			{ x: 1000, time: 300 },
		];
		expect(originalHorizontalVelocity(samples)).toBe(0);
	});

	it("uses stride-relative nonlinear resistance for desktop and folder pages", () => {
		expect(applyOriginalEdgeResistance(108, 2, 1080)).toBeCloseTo(94.021);
		expect(applyOriginalEdgeResistance(108, 2, 860)).toBeCloseTo(87.927);
		expect(applyOriginalEdgeResistance(-968, 2, 860)).toBeCloseTo(-947.927);
	});

	it("rounds low-speed position and advances at most one page for a fling", () => {
		expect(resolveOriginalTargetPage(-539, 0, 4, 1080)).toBe(0);
		expect(resolveOriginalTargetPage(-541, 0, 4, 1080)).toBe(1);
		expect(resolveOriginalTargetPage(-120, -1001, 4, 1080)).toBe(1);
		expect(resolveOriginalTargetPage(-120, -1000, 4, 1080)).toBe(0);
	});
});
