import { describe, expect, it } from "vitest";
import { measureCssPixelsPerDp, normalizeCssPixelsPerDp } from "./DpScale";

describe("Android dp measurement", () => {
	it("derives one dp from the width of the 100dp measurement element", () => {
		const element = { getBoundingClientRect: () => ({ width: 125 }) };
		expect(measureCssPixelsPerDp(element)).toBe(1.25);
	});

	it("falls back to one CSS pixel for unavailable or invalid measurements", () => {
		expect(measureCssPixelsPerDp(undefined)).toBe(1);
		expect(measureCssPixelsPerDp({ getBoundingClientRect: () => ({ width: 0 }) })).toBe(1);
		expect(normalizeCssPixelsPerDp(Number.NaN)).toBe(1);
	});
});
