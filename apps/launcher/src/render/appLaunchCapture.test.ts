import { describe, expect, it } from "vitest";
import {
	ORIGINAL_APP_LAUNCH_SIDE_LENGTH,
	appLaunchTextureSampleFrame,
	originalAppLaunchShadowWorldZ,
	originalAppLaunchSideSampleRects,
} from "./appLaunchCapture";

describe("original app-launch capture geometry", () => {
	it("preserves screen coordinates through cropped and downsampled texture frames", () => {
		expect(
			appLaunchTextureSampleFrame(
				{ x: 20, y: 30, width: 540, height: 1170 },
				{ width: 1080, height: 2340 },
				{ x: 360, y: 540, width: 360, height: 540 },
			),
		).toEqual({ x: 200, y: 300, width: 180, height: 270 });
	});

	it("samples four independent strips from the clicked Cell edges", () => {
		const source = { x: 120, y: 240, width: 360, height: 540 };

		expect(originalAppLaunchSideSampleRects(source)).toEqual({
			left: { x: 120, y: 240, width: 18, height: 540 },
			top: { x: 120, y: 240, width: 360, height: 18 },
			right: { x: 462, y: 240, width: 18, height: 540 },
			bottom: { x: 120, y: 762, width: 360, height: 18 },
		});
		expect(ORIGINAL_APP_LAUNCH_SIDE_LENGTH).toBe(72);
	});

	it("places the background patch behind the prism using the recovered depth", () => {
		const viewport = { width: 1080, height: 2340 };
		const source = { x: 0, y: 1800, width: 360, height: 300 };
		const depth = originalAppLaunchShadowWorldZ(source, viewport);
		const projectionScale = viewport.height / (viewport.height - depth);
		const originalScale = viewport.width / source.width;

		expect(depth).toBe(-9360);
		// computeShadowMVP scales the patch by this ratio before perspective;
		// the two factors cancel so it projects onto the source rectangle.
		expect((2 * originalScale - 1) * projectionScale).toBeCloseTo(1);
	});

	it("rejects a source smaller than the recovered side strip", () => {
		expect(() => originalAppLaunchSideSampleRects({ x: 0, y: 0, width: 17, height: 100 })).toThrow(
			/side strip/,
		);
	});
});
