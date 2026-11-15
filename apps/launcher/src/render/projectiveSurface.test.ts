import { describe, expect, it } from "vitest";
import {
	originalDirectionalBrightness,
	projectiveBackdropMaskBounds,
	projectivePlaneClipDepths,
} from "./projectiveSurface";
import { createSpatialNode, LAUNCHER_CAMERA } from "./spatial";

describe("original projective page lighting", () => {
	it("recovers the original 0.4 ambient plus 0.6 directional response", () => {
		expect(originalDirectionalBrightness(0, 0, LAUNCHER_CAMERA)).toBeCloseTo(1);
		expect(originalDirectionalBrightness(Math.PI / 2, 0, LAUNCHER_CAMERA)).toBeCloseTo(0.4);
	});

	it("brightens the camera-near edge and darkens the far edge", () => {
		const rotation = -Math.PI / 4;
		const leftWorldZ = -380;
		const rightWorldZ = 380;
		expect(originalDirectionalBrightness(rotation, rightWorldZ, LAUNCHER_CAMERA)).toBeGreaterThan(
			originalDirectionalBrightness(rotation, leftWorldZ, LAUNCHER_CAMERA),
		);
	});

	it("preserves both near and far edges of one rotated plane in clip depth", () => {
		const pose = createSpatialNode({ x: 540, y: 1170, z: 0 });
		pose.rotation.y = -Math.PI / 2;
		const depths = projectivePlaneClipDepths(
			pose,
			{ width: 360, height: 420 },
			new Float32Array([0, 0.5, 1, 0.5]),
		);

		// With this rotation the right edge is closer to the camera. A single
		// whole-Cell zIndex cannot preserve this relation, but the depth buffer can.
		expect(depths[1]).toBeLessThan(depths[0]!);
	});
});

describe("projective Gaussian backdrop geometry", () => {
	it("preserves the original four-pixel inter-cell overlap", () => {
		expect(
			projectiveBackdropMaskBounds(
				{
					slotIndex: 0,
					row: 0,
					column: 0,
					center: { x: 180, y: 330 },
					size: { width: 360, height: 420 },
				},
				"cell-overlap-4",
			),
		).toEqual({ x: -2, y: 118, width: 364, height: 424 });
	});

	it("keeps transparent-theme projective masks exact", () => {
		expect(
			projectiveBackdropMaskBounds(
				{
					slotIndex: 0,
					row: 0,
					column: 0,
					center: { x: 180, y: 330 },
					size: { width: 360, height: 420 },
				},
				"exact",
			),
		).toEqual({ x: 0, y: 120, width: 360, height: 420 });
	});
});
