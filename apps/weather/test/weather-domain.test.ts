import { describe, expect, it } from "vitest";
import { calculateChinaAqi, pollutantValue } from "../src/domain/air-quality.ts";

describe("weather domain", () => {
	it("converts CO from API µg/m³ to displayed mg/m³", () => {
		expect(pollutantValue("co", 188)).toBe("0.2");
	});

	it("calculates realtime AQI with the Chinese HJ 633—2026 breakpoints", () => {
		expect(
			calculateChinaAqi({ pm10: null, pm2_5: 30, no2: null, o3: null, so2: null, co: null }),
		).toBe(50);
		expect(
			calculateChinaAqi({ pm10: null, pm2_5: 31, no2: null, o3: null, so2: null, co: null }),
		).toBe(52);
		expect(
			calculateChinaAqi({ pm10: 120, pm2_5: null, no2: null, o3: null, so2: null, co: null }),
		).toBe(100);
		expect(
			calculateChinaAqi({ pm10: null, pm2_5: 61, no2: null, o3: null, so2: null, co: null }),
		).toBe(101);
		expect(
			calculateChinaAqi({
				pm10: null,
				pm2_5: null,
				no2: 200,
				o3: null,
				so2: 900,
				co: 10_000,
			}),
		).toBe(200);
		expect(
			calculateChinaAqi({ pm10: null, pm2_5: null, no2: null, o3: null, so2: null, co: null }),
		).toBeNull();
	});
});
