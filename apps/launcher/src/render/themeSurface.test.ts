import { describe, expect, it } from "vitest";
import { backdropCompositeThemeSurface } from "../theme/contract";
import {
	createThemeSurface,
	createThemeSurfaceForegroundOverlay,
	ORIGINAL_GAUSSIAN_SURFACE_OVERLAP,
	backdropSurfaceSize,
} from "./themeSurface";

describe("Gaussian theme surface geometry", () => {
	it("overlaps each original Cell by four pixels without resizing its foreground", () => {
		expect(backdropSurfaceSize(360, 420, "cell-overlap-4")).toEqual({
			width: 360 + ORIGINAL_GAUSSIAN_SURFACE_OVERLAP,
			height: 420 + ORIGINAL_GAUSSIAN_SURFACE_OVERLAP,
		});
	});

	it("does not add Aero overlap to exact transparent and system surfaces", () => {
		expect(backdropSurfaceSize(360, 420, "exact")).toEqual({ width: 360, height: 420 });
	});

	it("rejects semantic composition instead of silently dropping it without a renderer", () => {
		expect(() =>
			createThemeSurface(backdropCompositeThemeSurface("missing-renderer.png"), 360, 420),
		).toThrow(/require ThemeSurfaceRenderer/);
	});

	it("quarter-turns a texture cover while preserving the requested surface geometry", () => {
		const layer = createThemeSurfaceForegroundOverlay(
			{
				kind: "texture",
				foreground: "side-strip.png",
				foregroundRotation: "counter-clockwise-90",
			},
			1080,
			420,
		);

		expect(layer.width).toBe(1080);
		expect(layer.height).toBe(420);
		expect(layer.foreground.rotation).toBe(-Math.PI / 2);
		expect(layer.foreground.width).toBe(420);
		expect(layer.foreground.height).toBe(1080);
	});
});
