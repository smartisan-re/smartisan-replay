import { describe, expect, it } from "vitest";
import { appLaunchFrame, beginAppLaunchTransition, sampleAppLaunchTransition } from "./appLaunch";

describe("app launch transition clock", () => {
	it("scales a redirected run by its remaining distance", () => {
		const opening = beginAppLaunchTransition(0, 1, 100, 800);
		expect(opening.durationMs).toBe(800);
		expect(sampleAppLaunchTransition(opening, 300).progress).toBe(0.25);

		const closing = beginAppLaunchTransition(0.25, 0, 300, 600);
		expect(closing.durationMs).toBe(150);
		expect(sampleAppLaunchTransition(closing, 300).progress).toBe(0.25);
		expect(sampleAppLaunchTransition(closing, 450)).toEqual(appLaunchFrame(0, 0, true));
	});

	it("keeps the HTML surface interactive only at the stable app endpoint", () => {
		expect(appLaunchFrame(0, 1, false)).toMatchObject({
			phase: "opening",
			surfaceInteractive: false,
		});
		expect(appLaunchFrame(1, 1, true)).toMatchObject({
			phase: "app",
			surfaceInteractive: true,
		});
		expect(appLaunchFrame(0.4, 0, false)).toMatchObject({
			phase: "closing",
			surfaceInteractive: false,
		});
	});

	it("rejects invalid clock inputs instead of hiding bad geometry state", () => {
		expect(() => beginAppLaunchTransition(-0.1, 1, 0, 300)).toThrow(RangeError);
		expect(() => beginAppLaunchTransition(0, 1, Number.NaN, 300)).toThrow(RangeError);
		expect(() => beginAppLaunchTransition(0, 1, 0, -1)).toThrow(RangeError);
		expect(() => appLaunchFrame(0.5, 1, true)).toThrow(RangeError);
	});
});
