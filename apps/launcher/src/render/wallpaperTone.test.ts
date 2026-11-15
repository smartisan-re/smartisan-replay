import { describe, expect, it } from "vitest";
import {
	ORIGINAL_LIGHT_VARIANT_THRESHOLD,
	originalBrightnessSampleSize,
	perceivedBrightness,
	toneVariantForBrightness,
	transparentWallpaperToneFrames,
} from "./wallpaperTone";

describe("original transparent wallpaper tone policy", () => {
	it("uses the recovered perceived-brightness channel weights", () => {
		expect(perceivedBrightness(new Uint8ClampedArray([255, 0, 0, 255]))).toBeCloseTo(255 * 0.21);
		expect(perceivedBrightness(new Uint8ClampedArray([0, 255, 0, 255]))).toBeCloseTo(255 * 0.72);
		expect(perceivedBrightness(new Uint8ClampedArray([0, 0, 255, 255]))).toBeCloseTo(255 * 0.07);
	});

	it("floors each sampled dimension to one fifth without filtering", () => {
		expect(originalBrightnessSampleSize(1080)).toBe(216);
		expect(originalBrightnessSampleSize(90)).toBe(18);
		expect(originalBrightnessSampleSize(5)).toBe(5);
	});

	it("selects `_light` at the original normal-phone threshold", () => {
		expect(toneVariantForBrightness(ORIGINAL_LIGHT_VARIANT_THRESHOLD - 0.01)).toBe("dark");
		expect(toneVariantForBrightness(ORIGINAL_LIGHT_VARIANT_THRESHOLD)).toBe("light");
	});

	it("analyzes the complete wallpaper plus the original top and bottom strips", () => {
		expect(transparentWallpaperToneFrames(1080, 2340)).toEqual({
			content: { x: 0, y: 0, width: 1080, height: 2340 },
			status: { x: 0, y: 0, width: 1080, height: 90 },
			navigation: { x: 0, y: 2196, width: 1080, height: 144 },
		});
	});
});
