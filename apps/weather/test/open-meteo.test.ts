import { describe, expect, it } from "vitest";
import {
	buildWeatherReport,
	insertSunriseAndSunset,
	type AirQualityResponse,
	type ForecastResponse,
} from "../src/api/open-meteo.ts";
import type { City, DailyForecast, HourlyWeatherForecast } from "../src/model.ts";

function hourlyWeatherRange(start: string, length: number): HourlyWeatherForecast[] {
	const startTime = Date.parse(`${start}:00Z`);
	return Array.from({ length }, (_, index) => ({
		kind: "weather",
		time: new Date(startTime + index * 60 * 60 * 1000).toISOString().slice(0, 16),
		temperatureC: 20,
		weatherCode: 63,
		isDay: true,
	}));
}

const sunEventDays: DailyForecast[] = [
	{
		date: "2026-08-12",
		weatherCode: 1,
		maximumC: 30,
		minimumC: 20,
		uvIndexMax: 7,
		sunrise: "2026-08-12T05:37",
		sunset: "2026-08-12T18:42",
	},
	{
		date: "2026-08-13",
		weatherCode: 1,
		maximumC: 31,
		minimumC: 21,
		uvIndexMax: 7,
		sunrise: "2026-08-13T05:38",
		sunset: "2026-08-13T18:41",
	},
];

describe("original sunrise and sunset insertion", () => {
	it("selects the original pair from the first forecast time", () => {
		const beforeSunrise = insertSunriseAndSunset(
			hourlyWeatherRange("2026-08-12T05:00", 15),
			sunEventDays,
		);
		const duringDay = insertSunriseAndSunset(
			hourlyWeatherRange("2026-08-12T12:00", 19),
			sunEventDays,
		);
		const afterSunset = insertSunriseAndSunset(
			hourlyWeatherRange("2026-08-12T20:00", 24),
			sunEventDays,
		);

		expect(beforeSunrise.filter((item) => item.sunEvent).map((item) => item.sunEvent)).toEqual([
			"sunrise",
			"sunset",
		]);
		expect(duringDay.filter((item) => item.sunEvent).map((item) => item.sunEvent)).toEqual([
			"sunset",
			"sunrise",
		]);
		expect(afterSunset.filter((item) => item.sunEvent).map((item) => item.sunEvent)).toEqual([
			"sunrise",
			"sunset",
		]);
	});

	it("inserts non-hour events and keeps the weather icon data for exact-hour events", () => {
		const inserted = insertSunriseAndSunset(
			hourlyWeatherRange("2026-08-12T05:00", 15),
			sunEventDays,
		);
		expect(inserted.find((item) => item.sunEvent === "sunrise")).toEqual({
			kind: "sun-event",
			time: "2026-08-12T05:37",
			sunEvent: "sunrise",
		});

		const exactHourDays = [{ ...sunEventDays[0]!, sunrise: "2026-08-12T06:00" }, sunEventDays[1]!];
		const exact = insertSunriseAndSunset(hourlyWeatherRange("2026-08-12T05:00", 15), exactHourDays);
		expect(exact.find((item) => item.sunEvent === "sunrise")).toMatchObject({
			kind: "weather",
			time: "2026-08-12T06:00",
			weatherCode: 63,
			temperatureC: 20,
			sunEvent: "sunrise",
		});
	});
});

describe("Open-Meteo response mapping", () => {
	it("excludes yesterday from forecasts but uses its matching hour for temperature comparison", () => {
		const city: City = {
			id: "beijing-cn",
			name: "北京",
			latitude: 39.9,
			longitude: 116.4,
			timezone: "Asia/Shanghai",
		};
		const yesterdayHours = Array.from(
			{ length: 24 },
			(_, hour) => `2026-08-11T${String(hour).padStart(2, "0")}:00`,
		);
		const todayHours = Array.from(
			{ length: 24 },
			(_, hour) => `2026-08-12T${String(hour).padStart(2, "0")}:00`,
		);
		const times = [...yesterdayHours, ...todayHours];
		const forecast: ForecastResponse = {
			current: {
				time: "2026-08-12T10:00",
				temperature_2m: 30,
				relative_humidity_2m: 55,
				apparent_temperature: 32,
				weather_code: 1,
				wind_speed_10m: 12,
				wind_direction_10m: 135,
			},
			hourly: {
				time: times,
				temperature_2m: times.map((_, index) => (index === 10 ? 27 : 30)),
				weather_code: times.map(() => 1),
				is_day: times.map((time) => {
					const hour = Number(time.slice(11, 13));
					return hour >= 6 && hour < 18 ? 1 : 0;
				}),
			},
			daily: {
				time: Array.from({ length: 8 }, (_, index) => `2026-08-${11 + index}`),
				weather_code: Array.from({ length: 8 }, () => 1),
				temperature_2m_max: Array.from({ length: 8 }, (_, index) => (index === 0 ? 36 : 34)),
				temperature_2m_min: Array.from({ length: 8 }, () => 23),
				uv_index_max: Array.from({ length: 8 }, () => 7),
				sunrise: Array.from({ length: 8 }, (_, index) => `2026-08-${11 + index}T05:37`),
				sunset: Array.from({ length: 8 }, (_, index) => `2026-08-${11 + index}T18:42`),
			},
		};
		const air: AirQualityResponse = {
			current: {
				time: "2026-08-12T10:00",
				pm10: 22,
				pm2_5: 12,
				carbon_monoxide: 188,
				nitrogen_dioxide: 18,
				sulphur_dioxide: 5,
				ozone: 70,
				uv_index: 5.5,
			},
		};

		const report = buildWeatherReport(city, forecast, air, "2026-08-12T02:01:00.000Z");

		expect(report.today.maximumC).toBe(34);
		expect(report.hourly[0]?.time).toBe("2026-08-12T00:00");
		expect(report.daily).toHaveLength(7);
		expect(report.daily[0]?.date).toBe("2026-08-12");
		expect(report.current.temperatureChangeFromYesterdayC).toBe(3);
	});
});
