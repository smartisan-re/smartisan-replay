import { describe, expect, it } from "vitest";
import { createTextureCanvas } from "./textureCanvas";

describe("texture Canvas adapter", () => {
	it("does not require the ordinary-shadow-only Canvas filter API", () => {
		const context = {
			imageSmoothingEnabled: false,
			imageSmoothingQuality: "low",
		} as unknown as CanvasRenderingContext2D;
		const canvas = {
			width: 0,
			height: 0,
			getContext: () => context,
		} as unknown as HTMLCanvasElement;

		const result = createTextureCanvas(() => canvas, 256);

		expect(result).toEqual({ canvas, context });
		expect(canvas.width).toBe(256);
		expect(canvas.height).toBe(256);
		expect(context.imageSmoothingEnabled).toBe(true);
		expect(context.imageSmoothingQuality).toBe("high");
	});
});
