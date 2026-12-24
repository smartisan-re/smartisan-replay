import { describe, expect, it } from "vitest";
import {
	ORIGINAL_SENSED_ICON_SHADOW,
	SENSED_ICON_SHADOW_SIMULATOR_DEFAULT_ROTATION,
	createDefaultSensedIconShadowSimulation,
	resolveSensedIconShadowFrame,
	sensedIconShadowDirection,
	sensedIconShadowLightEasing,
	sensedIconShadowLightFactor,
	sensedIconShadowLayers,
	sensedIconShadowProfile,
	sensedIconShadowSolarDirection,
} from "./sensedIconShadow";

describe("sensed icon shadow", () => {
	it("starts disabled at current local time with an upright Web sensor fixture", () => {
		expect(
			createDefaultSensedIconShadowSimulation({ getHours: () => 9, getMinutes: () => 30 }),
		).toEqual({
			enabled: false,
			weather: "sunny",
			ambientLux: 100,
			hourOfDay: 9.5,
			deviceRotation: { x: -90, y: 0, z: 0 },
		});
		expect(SENSED_ICON_SHADOW_SIMULATOR_DEFAULT_ROTATION).toEqual({ x: -90, y: 0, z: 0 });
		expect(
			createDefaultSensedIconShadowSimulation({ getHours: () => 2, getMinutes: () => 30 })
				.hourOfDay,
		).toBe(12);
	});

	it("uses an oblique default light direction instead of the flat-device noon direction", () => {
		const direction = sensedIconShadowDirection(12, SENSED_ICON_SHADOW_SIMULATOR_DEFAULT_ROTATION);
		expect(direction.x).toBeCloseTo(0, 8);
		expect(direction.y).toBeCloseTo(1, 8);
		expect(direction.z).toBeCloseTo(0, 8);
	});

	it("keeps the two reachable 8.5.3 weather profiles exact", () => {
		expect(sensedIconShadowProfile("sunny")).toMatchObject({
			distances: [2, 3, 4, 5, 6, 7, 9, 10],
			opacities: [0.12, 0.12, 0.12, 0.11, 0.1, 0.08, 0.06, 0.03],
			textureIndices: [1, 1, 2, 2, 3, 4, 5, 7],
			lengthFactor: 1.35,
			baseOpacity: 0.5,
		});
		expect(sensedIconShadowProfile("other")).toMatchObject({
			distances: [0, 1, 2, 4, 6, 8, 11, 13],
			opacities: [0.12, 0.12, 0.12, 0.12, 0.12, 0.1, 0.08, 0.02],
			textureIndices: [1, 2, 3, 4, 5, 6, 7, 8],
			lengthFactor: 1.2,
			baseOpacity: 0.7,
		});
		expect(ORIGINAL_SENSED_ICON_SHADOW.textureBlurRadii).toEqual([1, 1, 2, 3, 7, 10, 15, 20]);
	});

	it("keeps projection distance, pre-blur and attenuation in one ordered layer plan", () => {
		expect(sensedIconShadowLayers(sensedIconShadowProfile("sunny"))).toEqual([
			{ distance: 2, opacityWeight: 0.12, textureIndex: 1, blurRadius: 1 },
			{ distance: 3, opacityWeight: 0.12, textureIndex: 1, blurRadius: 1 },
			{ distance: 4, opacityWeight: 0.12, textureIndex: 2, blurRadius: 1 },
			{ distance: 5, opacityWeight: 0.11, textureIndex: 2, blurRadius: 1 },
			{ distance: 6, opacityWeight: 0.1, textureIndex: 3, blurRadius: 2 },
			{ distance: 7, opacityWeight: 0.08, textureIndex: 4, blurRadius: 3 },
			{ distance: 9, opacityWeight: 0.06, textureIndex: 5, blurRadius: 7 },
			{ distance: 10, opacityWeight: 0.03, textureIndex: 7, blurRadius: 15 },
		]);
		expect(sensedIconShadowLayers(sensedIconShadowProfile("other"))).toEqual([
			{ distance: 0, opacityWeight: 0.12, textureIndex: 1, blurRadius: 1 },
			{ distance: 1, opacityWeight: 0.12, textureIndex: 2, blurRadius: 1 },
			{ distance: 2, opacityWeight: 0.12, textureIndex: 3, blurRadius: 2 },
			{ distance: 4, opacityWeight: 0.12, textureIndex: 4, blurRadius: 3 },
			{ distance: 6, opacityWeight: 0.12, textureIndex: 5, blurRadius: 7 },
			{ distance: 8, opacityWeight: 0.1, textureIndex: 6, blurRadius: 10 },
			{ distance: 11, opacityWeight: 0.08, textureIndex: 7, blurRadius: 15 },
			{ distance: 13, opacityWeight: 0.02, textureIndex: 8, blurRadius: 20 },
		]);
	});

	it("ports the original lux clamp and logarithmic strength", () => {
		expect(sensedIconShadowLightFactor(0)).toBeCloseTo(Math.log(51) / 10, 8);
		expect(sensedIconShadowLightFactor(100)).toBeCloseTo(Math.log(51) / 10, 8);
		expect(sensedIconShadowLightFactor(10_000)).toBeCloseTo(Math.log(5001) / 10, 8);
		expect(sensedIconShadowLightFactor(100_000)).toBeCloseTo(Math.log(5001) / 10, 8);
	});

	it("uses the recovered 0.4/0/0.2/1 light interpolation", () => {
		expect(ORIGINAL_SENSED_ICON_SHADOW.lightTransitionDurationMs).toBe(2000);
		expect(sensedIconShadowLightEasing(0)).toBe(0);
		expect(sensedIconShadowLightEasing(0.5)).toBeCloseTo(0.77556, 4);
		expect(sensedIconShadowLightEasing(1)).toBe(1);
	});

	it("maps 06:00–18:00 across the solar half-circle and night to noon", () => {
		expect(sensedIconShadowSolarDirection(6)).toEqual({ x: 1, y: 0, z: 0 });
		expect(sensedIconShadowSolarDirection(12).x).toBeCloseTo(0, 8);
		expect(sensedIconShadowSolarDirection(12).z).toBeCloseTo(1, 8);
		expect(sensedIconShadowSolarDirection(18).x).toBeCloseTo(-1, 8);
		expect(sensedIconShadowSolarDirection(2).z).toBeCloseTo(1, 8);
	});

	it("adapts zero device rotation without changing the original direction", () => {
		expect(sensedIconShadowDirection(6, { x: 0, y: 0, z: 0 })).toEqual({
			x: 1,
			y: -0,
			z: 0,
		});
		const frame = resolveSensedIconShadowFrame({
			enabled: true,
			weather: "sunny",
			ambientLux: 100,
			hourOfDay: 12,
			deviceRotation: { x: 0, y: 0, z: 0 },
		});
		expect(frame.lightPosition.x).toBeCloseTo(0, 8);
		expect(frame.lightPosition.y).toBeCloseTo(0, 8);
		expect(frame.lightPosition.z).toBeCloseTo(4000, 8);
		expect(frame.opacityFactor).toBeCloseTo((Math.log(51) / 10) * 0.5, 8);
		expect(frame.lengthFactor).toBe(1.35);
	});

	it("selects shadow length through the weather profile rather than a UI override", () => {
		const frame = resolveSensedIconShadowFrame({
			enabled: true,
			weather: "other",
			ambientLux: 100,
			hourOfDay: 12,
			deviceRotation: { x: 0, y: 0, z: 0 },
		});
		expect(frame.lengthFactor).toBe(1.2);
	});

	it("lets pitch, roll and non-noon yaw author distinct sensor directions", () => {
		const pitch = sensedIconShadowDirection(12, { x: 90, y: 0, z: 0 });
		expect(pitch.y).toBeCloseTo(-1, 8);
		expect(pitch.z).toBeCloseTo(0, 8);

		const roll = sensedIconShadowDirection(12, { x: 0, y: 90, z: 0 });
		expect(roll.x).toBeCloseTo(-1, 8);
		expect(roll.z).toBeCloseTo(0, 8);

		const yaw = sensedIconShadowDirection(6, { x: 0, y: 0, z: 90 });
		expect(yaw.x).toBeCloseTo(0, 8);
		expect(yaw.y).toBeCloseTo(1, 8);
	});
});
