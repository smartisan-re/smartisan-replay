import { describe, expect, it } from "vitest";
import {
	resolveSensedIconShadowFrame,
	sensedIconShadowProfile,
	type SensedIconShadowWeather,
} from "../animation/sensedIconShadow";
import {
	SENSED_ICON_SHADOW_WEB_PROJECTION_SCALE,
	sensedIconShadowUniformLengthFactor,
	sensedIconShadowViewUpdate,
} from "./sensedIconShadow";

function frame(enabled: boolean, weather: SensedIconShadowWeather, hourOfDay = 12) {
	return resolveSensedIconShadowFrame({
		enabled,
		weather,
		ambientLux: 100,
		hourOfDay,
		deviceRotation: { x: -90, y: 0, z: 0 },
	});
}

describe("sensed icon-shadow Web projection adapter", () => {
	it("keeps the original weather ratio while matching the device-observed other-weather length", () => {
		expect(SENSED_ICON_SHADOW_WEB_PROJECTION_SCALE).toBeCloseTo(20 / 3, 8);
		expect(
			sensedIconShadowUniformLengthFactor(sensedIconShadowProfile("other").lengthFactor),
		).toBeCloseTo(8, 8);
		expect(
			sensedIconShadowUniformLengthFactor(sensedIconShadowProfile("sunny").lengthFactor),
		).toBeCloseTo(9, 8);
	});

	it("touches Cell resources only for visibility or weather-profile changes", () => {
		const disabledSunny = frame(false, "sunny");
		const enabledSunny = frame(true, "sunny");
		const enabledSunnyAtMorning = frame(true, "sunny", 8);
		const enabledOther = frame(true, "other");

		expect(sensedIconShadowViewUpdate(disabledSunny, frame(false, "other"))).toBe("none");
		expect(sensedIconShadowViewUpdate(disabledSunny, enabledSunny)).toBe("profile");
		expect(sensedIconShadowViewUpdate(enabledSunny, enabledSunnyAtMorning)).toBe("none");
		expect(sensedIconShadowViewUpdate(enabledSunny, enabledOther)).toBe("profile");
		expect(sensedIconShadowViewUpdate(enabledOther, frame(false, "other"))).toBe("visibility");
	});
});
