export interface City {
	id: string;
	name: string;
	latitude: number;
	longitude: number;
	timezone: string;
	country?: string;
	admin1?: string;
	displayParentRegion?: boolean;
}

export type SunEvent = "sunrise" | "sunset";

export interface HourlyWeatherForecast {
	kind: "weather";
	time: string;
	temperatureC: number;
	weatherCode: number;
	isDay: boolean;
	sunEvent?: SunEvent;
}

export interface HourlySunEvent {
	kind: "sun-event";
	time: string;
	sunEvent: SunEvent;
}

export type HourlyForecast = HourlyWeatherForecast | HourlySunEvent;

export interface DailyForecast {
	date: string;
	weatherCode: number;
	maximumC: number;
	minimumC: number;
	uvIndexMax: number;
	sunrise: string;
	sunset: string;
}

export interface AirQuality {
	aqi: number | null;
	pm10: number | null;
	pm2_5: number | null;
	no2: number | null;
	o3: number | null;
	so2: number | null;
	co: number | null;
}

export interface WeatherReport {
	city: City;
	observedAt: string;
	fetchedAt: string;
	current: {
		temperatureC: number;
		weatherCode: number;
		relativeHumidity: number;
		apparentTemperatureC: number;
		windSpeedKmh: number;
		windDirectionDegrees: number;
		uvIndex: number | null;
		temperatureChangeFromYesterdayC: number | null;
	};
	today: DailyForecast;
	hourly: HourlyForecast[];
	daily: DailyForecast[];
	airQuality: AirQuality;
}
