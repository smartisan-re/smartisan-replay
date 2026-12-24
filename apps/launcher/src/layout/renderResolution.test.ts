import { describe, expect, it } from "vitest";
import { DEFAULT_DESKTOP_LAYOUT, launcherTextureResolutionForDensityMode } from "./design";
import {
	DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID,
	LAUNCHER_RENDER_RESOLUTION_IDS,
	launcherDesignRasterScale,
	launcherOutputRasterSize,
	launcherRendererViewport,
	resolveLauncherRenderResolution,
} from "./renderResolution";

describe("launcher render resolution", () => {
	it("keeps output raster selection independent from Android layout geometry", () => {
		expect(DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID).toBe("1080x2340");
		expect(LAUNCHER_RENDER_RESOLUTION_IDS).toEqual(["1080x2340"]);
		expect(
			LAUNCHER_RENDER_RESOLUTION_IDS.map((id) =>
				launcherOutputRasterSize(resolveLauncherRenderResolution(id)),
			),
		).toEqual([{ width: 1080, height: 2340 }]);
		expect(DEFAULT_DESKTOP_LAYOUT.viewport).toEqual({ width: 1080, height: 2340 });
		expect(
			launcherTextureResolutionForDensityMode(DEFAULT_DESKTOP_LAYOUT.deviceProfile.densityMode),
		).toBe("1080p");
		expect(
			launcherDesignRasterScale(
				DEFAULT_DESKTOP_LAYOUT.viewport,
				resolveLauncherRenderResolution("1080x2340"),
			),
		).toBe(1);
	});

	it("rejects an output raster that would distort the device viewport", () => {
		expect(() =>
			launcherDesignRasterScale(
				{ width: 1080, height: 1920 },
				resolveLauncherRenderResolution("1080x2340"),
			),
		).toThrow(/must match the device viewport aspect ratio/);
	});

	it.each([
		[886, 1365],
		[1280, 720],
		[1440, 3120],
	])("resolves the selected raster inside a %d × %d host", (hostWidth, hostHeight) => {
		for (const id of LAUNCHER_RENDER_RESOLUTION_IDS) {
			const viewport = launcherRendererViewport(
				hostWidth,
				hostHeight,
				DEFAULT_DESKTOP_LAYOUT.viewport,
				resolveLauncherRenderResolution(id),
			);
			const fittedWidth =
				DEFAULT_DESKTOP_LAYOUT.viewport.width *
				viewport.transform.scale *
				viewport.rendererResolution;
			const fittedHeight =
				DEFAULT_DESKTOP_LAYOUT.viewport.height *
				viewport.transform.scale *
				viewport.rendererResolution;
			expect(fittedWidth).toBeCloseTo(viewport.outputRaster.width);
			expect(fittedHeight).toBeCloseTo(viewport.outputRaster.height);
		}
	});

	it("uses the logical viewport when the host has not been laid out yet", () => {
		expect(
			launcherRendererViewport(
				0,
				0,
				DEFAULT_DESKTOP_LAYOUT.viewport,
				resolveLauncherRenderResolution("1080x2340"),
			),
		).toMatchObject({
			hostWidth: 1080,
			hostHeight: 2340,
			rendererResolution: 1,
			transform: { x: 0, y: 0, scale: 1 },
			outputRaster: { width: 1080, height: 2340 },
		});
	});
});
