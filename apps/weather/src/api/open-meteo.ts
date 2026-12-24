import { calculateChinaAqi, type PollutantConcentrations } from "../domain/air-quality.ts";
import type {
	AirQuality,
	City,
	DailyForecast,
	HourlyForecast,
	HourlyWeatherForecast,
	SunEvent,
	WeatherReport,
} from "../model";

const FORECAST_ENDPOINT = "https://api.open-meteo.com/v1/forecast";
const AIR_QUALITY_ENDPOINT = "https://air-quality-api.open-meteo.com/v1/air-quality";

interface ForecastResponse {
	current: {
		time: string;
		temperature_2m: number;
		relative_humidity_2m: number;
		apparent_temperature: number;
		weather_code: number;
		wind_speed_10m: number;
		wind_direction_10m: number;
	};
	hourly: {
		time: string[];
		temperature_2m: number[];
		weather_code: number[];
		is_day: number[];
	};
	daily: {
		time: string[];
		weather_code: number[];
		temperature_2m_max: number[];
		temperature_2m_min: number[];
		uv_index_max: number[];
		sunrise: string[];
		sunset: string[];
	};
}

interface AirQualityResponse {
	current: {
		time: string;
		pm10: number | null;
		pm2_5: number | null;
		carbon_monoxide: number | null;
		nitrogen_dioxide: number | null;
		sulphur_dioxide: number | null;
		ozone: number | null;
		uv_index: number | null;
	};
}

function appendList(params: URLSearchParams, key: string, values: readonly string[]) {
	params.set(key, values.join(","));
}

async function requestJson<T>(url: URL, signal?: AbortSignal): Promise<T> {
	const response = await fetch(url, {
		signal,
		cache: "no-store",
		headers: { Accept: "application/json" },
	});
	if (!response.ok) {
		throw new Error(`Open-Meteo 请求失败（${response.status}）`);
	}
	return (await response.json()) as T;
}

function nullableNumber(value: number | null | undefined): number | null {
	return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function valueAt<T>(values: readonly T[], index: number, field: string): T {
	const value = values[index];
	if (value === undefined) throw new Error(`天气响应缺少 ${field} 数据`);
	return value;
}

interface SunEventTime {
	time: string;
	sunEvent: SunEvent;
}

export function insertSunriseAndSunset(
	hourly: readonly HourlyWeatherForecast[],
	daily: readonly DailyForecast[],
): HourlyForecast[] {
	const firstTime = hourly[0]?.time;
	const lastTime = hourly.at(-1)?.time;
	if (firstTime === undefined || lastTime === undefined) return [];

	const firstDayIndex = daily.findIndex((day) => day.date === firstTime.slice(0, 10));
	if (firstDayIndex === -1) return [...hourly];

	const sunEvents = daily
		.slice(firstDayIndex, firstDayIndex + 2)
		.flatMap((day): SunEventTime[] => [
			{ time: day.sunrise, sunEvent: "sunrise" },
			{ time: day.sunset, sunEvent: "sunset" },
		])
		.filter(({ time }) => time >= firstTime)
		.sort((left, right) => left.time.localeCompare(right.time))
		.slice(0, 2)
		.filter(({ time }) => time <= lastTime);

	const result: HourlyForecast[] = [];
	let sunEventIndex = 0;
	for (const hour of hourly) {
		let sunEvent = sunEvents[sunEventIndex];
		while (sunEvent !== undefined && sunEvent.time < hour.time) {
			result.push({ kind: "sun-event", ...sunEvent });
			sunEventIndex += 1;
			sunEvent = sunEvents[sunEventIndex];
		}

		if (sunEvent?.time === hour.time) {
			result.push({ ...hour, sunEvent: sunEvent.sunEvent });
			sunEventIndex += 1;
		} else {
			result.push(hour);
		}
	}

	return result;
}

export function buildWeatherReport(
	city: City,
	forecast: ForecastResponse,
	air: AirQualityResponse,
	fetchedAt = new Date().toISOString(),
): WeatherReport {
	const todayDate = forecast.current.time.slice(0, 10);
	const currentHour = forecast.current.time.slice(0, 13);
	const currentHourlyIndex = forecast.hourly.time.findIndex(
		(time) => time.slice(0, 13) === currentHour,
	);
	const yesterdayHourlyIndex = currentHourlyIndex >= 24 ? currentHourlyIndex - 24 : -1;
	const yesterdayTemperature =
		yesterdayHourlyIndex >= 0
			? nullableNumber(forecast.hourly.temperature_2m[yesterdayHourlyIndex])
			: null;

	const daily: DailyForecast[] = forecast.daily.time.map((date, index) => ({
		date,
		weatherCode: valueAt(forecast.daily.weather_code, index, "daily.weather_code"),
		maximumC: valueAt(forecast.daily.temperature_2m_max, index, "daily.temperature_2m_max"),
		minimumC: valueAt(forecast.daily.temperature_2m_min, index, "daily.temperature_2m_min"),
		uvIndexMax: valueAt(forecast.daily.uv_index_max, index, "daily.uv_index_max"),
		sunrise: valueAt(forecast.daily.sunrise, index, "daily.sunrise"),
		sunset: valueAt(forecast.daily.sunset, index, "daily.sunset"),
	}));
	const today = daily.find((day) => day.date === todayDate) ?? daily[0];
	if (!today) throw new Error("天气响应没有逐日预报");

	const hourlyWeather = forecast.hourly.time.flatMap((time, index): HourlyWeatherForecast[] => {
		if (time.slice(0, 10) !== todayDate) return [];
		return [
			{
				kind: "weather",
				time,
				temperatureC: valueAt(forecast.hourly.temperature_2m, index, "hourly.temperature_2m"),
				weatherCode: valueAt(forecast.hourly.weather_code, index, "hourly.weather_code"),
				isDay: valueAt(forecast.hourly.is_day, index, "hourly.is_day") === 1,
			},
		];
	});
	const hourly = insertSunriseAndSunset(hourlyWeather, daily);

	const pollutantConcentrations: PollutantConcentrations = {
		pm10: nullableNumber(air.current.pm10),
		pm2_5: nullableNumber(air.current.pm2_5),
		no2: nullableNumber(air.current.nitrogen_dioxide),
		o3: nullableNumber(air.current.ozone),
		so2: nullableNumber(air.current.sulphur_dioxide),
		co: nullableNumber(air.current.carbon_monoxide),
	};
	const airQuality: AirQuality = {
		aqi: calculateChinaAqi(pollutantConcentrations),
		...pollutantConcentrations,
	};

	return {
		city,
		observedAt: forecast.current.time,
		fetchedAt,
		current: {
			temperatureC: forecast.current.temperature_2m,
			weatherCode: forecast.current.weather_code,
			relativeHumidity: forecast.current.relative_humidity_2m,
			apparentTemperatureC: forecast.current.apparent_temperature,
			windSpeedKmh: forecast.current.wind_speed_10m,
			windDirectionDegrees: forecast.current.wind_direction_10m,
			uvIndex: nullableNumber(air.current.uv_index),
			temperatureChangeFromYesterdayC:
				yesterdayTemperature === null
					? null
					: forecast.current.temperature_2m - yesterdayTemperature,
		},
		today,
		hourly,
		daily: daily.filter((day) => day.date >= todayDate).slice(0, 7),
		airQuality,
	};
}

export async function fetchWeather(city: City, signal?: AbortSignal): Promise<WeatherReport> {
	const forecastUrl = new URL(FORECAST_ENDPOINT);
	forecastUrl.searchParams.set("latitude", String(city.latitude));
	forecastUrl.searchParams.set("longitude", String(city.longitude));
	forecastUrl.searchParams.set("timezone", city.timezone || "auto");
	forecastUrl.searchParams.set("past_days", "1");
	forecastUrl.searchParams.set("forecast_days", "7");
	appendList(forecastUrl.searchParams, "current", [
		"temperature_2m",
		"relative_humidity_2m",
		"apparent_temperature",
		"weather_code",
		"wind_speed_10m",
		"wind_direction_10m",
	]);
	appendList(forecastUrl.searchParams, "hourly", ["temperature_2m", "weather_code", "is_day"]);
	appendList(forecastUrl.searchParams, "daily", [
		"weather_code",
		"temperature_2m_max",
		"temperature_2m_min",
		"uv_index_max",
		"sunrise",
		"sunset",
	]);

	const airUrl = new URL(AIR_QUALITY_ENDPOINT);
	airUrl.searchParams.set("latitude", String(city.latitude));
	airUrl.searchParams.set("longitude", String(city.longitude));
	airUrl.searchParams.set("timezone", city.timezone || "auto");
	appendList(airUrl.searchParams, "current", [
		"pm10",
		"pm2_5",
		"carbon_monoxide",
		"nitrogen_dioxide",
		"sulphur_dioxide",
		"ozone",
		"uv_index",
	]);

	const [forecast, air] = await Promise.all([
		requestJson<ForecastResponse>(forecastUrl, signal),
		requestJson<AirQualityResponse>(airUrl, signal),
	]);
	return buildWeatherReport(city, forecast, air);
}

export type { AirQualityResponse, ForecastResponse };
