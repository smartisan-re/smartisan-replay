import { describe, expect, it } from "vitest";
import {
	gaussianKernel,
	gaussianPassStepsForTarget,
	originalGaussianPassSteps,
} from "./gaussianBlur";
import { adaptiveBlackAmount } from "./themeBackdropRenderer";

const originalAeroTone = {
	kind: "adaptive-black",
	base: 0.18,
	quadratic: 0.4,
	max: 0.55,
} as const;

describe("Aero adaptive wallpaper tone", () => {
	it("ports the original quadratic darkness function", () => {
		expect(adaptiveBlackAmount(256, originalAeroTone)).toBeCloseTo(0.18);
		expect(adaptiveBlackAmount(128, originalAeroTone)).toBeCloseTo(0.28);
		expect(adaptiveBlackAmount(0, originalAeroTone)).toBeCloseTo(0.55);
	});

	it("clamps invalid brightness samples before applying the recovered formula", () => {
		expect(adaptiveBlackAmount(-100, originalAeroTone)).toBe(0.55);
		expect(adaptiveBlackAmount(500, originalAeroTone)).toBeCloseTo(0.18);
	});
});

describe("original Aero Gaussian pipeline", () => {
	it("uses the recovered 41-tap radius-20 normalized kernel", () => {
		const kernel = gaussianKernel(20);
		expect(kernel).toHaveLength(41);
		expect(kernel.reduce((sum, weight) => sum + weight, 0)).toBeCloseTo(1, 12);
		expect(kernel[0]).toBeCloseTo(kernel[40]!, 12);
		expect(kernel[20]).toBe(Math.max(...kernel));
	});

	it("keeps full-window texel offsets only for the first pass pair", () => {
		expect(originalGaussianPassSteps(1080, 2340, 6, 3)).toEqual([
			{ x: 1 / 1080, y: 0 },
			{ x: 0, y: 1 / 2340 },
			{ x: 1 / 180, y: 0 },
			{ x: 0, y: 1 / 390 },
			{ x: 1 / 180, y: 0 },
			{ x: 0, y: 1 / 390 },
		]);
	});

	it("uses the Cell-local target size after the first long-press pass pair", () => {
		expect(gaussianPassStepsForTarget(1080, 2340, 102, 121, 3)).toEqual([
			{ x: 1 / 1080, y: 0 },
			{ x: 0, y: 1 / 2340 },
			{ x: 1 / 102, y: 0 },
			{ x: 0, y: 1 / 121 },
			{ x: 1 / 102, y: 0 },
			{ x: 0, y: 1 / 121 },
		]);
	});
});
