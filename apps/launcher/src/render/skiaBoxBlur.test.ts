import { describe, expect, it } from "vitest";
import { skiaBlurAlpha, skiaBox3Parameters } from "./skiaBoxBlur";

function alphaBounds(alpha: Uint8ClampedArray, width: number) {
	const points = [...alpha.entries()]
		.filter(([, value]) => value > 0)
		.map(([index]) => ({ x: index % width, y: Math.floor(index / width) }));
	return {
		left: Math.min(...points.map(({ x }) => x)),
		top: Math.min(...points.map(({ y }) => y)),
		right: Math.max(...points.map(({ x }) => x)),
		bottom: Math.max(...points.map(({ y }) => y)),
	};
}

describe("Skia three-box Alpha blur", () => {
	it("recovers Skia's odd and even kernel plans", () => {
		expect(skiaBox3Parameters(1)).toEqual({
			kernelSize: 2,
			finalKernelSize: 3,
			lowOffset: 0,
			highOffset: 1,
		});
		expect(skiaBox3Parameters(7)).toEqual({
			kernelSize: 13,
			finalKernelSize: 13,
			lowOffset: 6,
			highOffset: 6,
		});
	});

	it("spreads a mask farther and lowers its peak as sigma grows", () => {
		const source = new Uint8ClampedArray(41 * 41);
		source[20 * 41 + 20] = 255;
		const near = skiaBlurAlpha(source, 41, 41, 1);
		const far = skiaBlurAlpha(source, 41, 41, 3);

		expect(alphaBounds(near, 41)).toEqual({ left: 18, top: 18, right: 22, bottom: 22 });
		expect(alphaBounds(far, 41)).toEqual({ left: 14, top: 14, right: 26, bottom: 26 });
		expect(far[20 * 41 + 20]).toBeLessThan(near[20 * 41 + 20]!);
	});
});
