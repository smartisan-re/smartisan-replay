import { describe, expect, it } from "vitest";
import {
	ORIGINAL_ICON_SHADOW_CANVAS_SIZE,
	ORIGINAL_ICON_SHADOW_CORE_SIZE,
	ordinaryIconShadowPlan,
} from "./ordinaryIconShadow";

describe("ordinary icon-shadow preprocessing", () => {
	it("keeps the original MODE_9 authoring canvas and source placement", () => {
		const plan = ordinaryIconShadowPlan("dark");

		expect(plan.canvasSize).toBe(ORIGINAL_ICON_SHADOW_CANVAS_SIZE);
		expect(plan.canvasSize).toBe(246);
		expect(plan.core).toEqual({ x: 27, y: 13.5, size: ORIGINAL_ICON_SHADOW_CORE_SIZE });
		expect(plan.core.size).toBe(192);
	});

	it.each([
		{
			family: "dark" as const,
			radii: [9, 3],
			alphas: [0x21 / 0xff, 0x29 / 0xff],
			borders: [23, 8],
			bitmapSizes: [256, 214],
			maskOffsetsY: [-23, -8],
			offsets: [3, 2],
			effectiveCoreOffsetsY: [12, 5],
		},
		{
			family: "light" as const,
			radii: [9, 3],
			alphas: [0x12 / 0xff, 0x12 / 0xff],
			borders: [23, 8],
			bitmapSizes: [256, 214],
			maskOffsetsY: [-23, -8],
			offsets: [3, 2],
			effectiveCoreOffsetsY: [12, 5],
		},
		{
			family: "transparent" as const,
			radii: [16, 10],
			alphas: [0x0b / 0xff, 0x0f / 0xff],
			borders: [39, 24],
			bitmapSizes: [302, 260],
			maskOffsetsY: [-39, -24],
			offsets: [6, 5],
			effectiveCoreOffsetsY: [22, 15],
		},
	])(
		"resolves the original $family resources and extracted-mask geometry",
		({
			family,
			radii,
			alphas,
			borders,
			bitmapSizes,
			maskOffsetsY,
			offsets,
			effectiveCoreOffsetsY,
		}) => {
			const layers = ordinaryIconShadowPlan(family).layers;

			expect(layers.map(({ radius }) => radius)).toEqual(radii);
			expect(layers.map(({ alpha }) => alpha)).toEqual(alphas);
			expect(layers.map(({ blurBorder }) => blurBorder)).toEqual(borders);
			expect(layers.map(({ bitmapSize }) => bitmapSize)).toEqual(bitmapSizes);
			expect(layers.map(({ normalMaskOffsetY }) => normalMaskOffsetY)).toEqual(maskOffsetsY);
			expect(layers.map(({ offsetY }) => offsetY)).toEqual(offsets);
			expect(layers.map(({ radius, offsetY }) => radius + offsetY)).toEqual(effectiveCoreOffsetsY);
		},
	);

	it("converts Launcher's multiplied legacy radius to the Skia sigma", () => {
		const [layer] = ordinaryIconShadowPlan("dark").layers;

		expect(layer.blurMaskRadius).toBe(13.5);
		expect(layer.blurSigma).toBeCloseTo(0.57735 * 13.5 + 0.5);
	});
});
