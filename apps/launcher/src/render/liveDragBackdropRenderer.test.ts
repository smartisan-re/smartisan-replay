import { describe, expect, it } from "vitest";
import { createDesktopLayout } from "../layout/design";
import { centeredLiveBackdropFrame, longPressGaussianTargetSize } from "./liveDragBackdropRenderer";

describe("original long-press Gaussian geometry", () => {
	it("uses the recovered mode-local render-target widths", () => {
		expect(longPressGaussianTargetSize(createDesktopLayout(9))).toEqual({
			width: 102,
			height: 151,
		});
		expect(longPressGaussianTargetSize(createDesktopLayout(12))).toEqual({
			width: 102,
			height: 121,
		});
		expect(longPressGaussianTargetSize(createDesktopLayout(16))).toEqual({
			width: 77,
			height: 122,
		});
		expect(longPressGaussianTargetSize(createDesktopLayout(20))).toEqual({
			width: 77,
			height: 101,
		});
	});

	it("tracks the complete projected Cell around its current drag center", () => {
		expect(centeredLiveBackdropFrame({ x: 540, y: 900 }, { width: 396, height: 470.8 })).toEqual({
			x: 342,
			y: 664.6,
			width: 396,
			height: 470.8,
		});
	});
});
