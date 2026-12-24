import { query, revalidate } from "@solidjs/router";
import { fetchWeather } from "../api/open-meteo.ts";
import { searchChinaCities } from "../china-cities.ts";
import type { City, WeatherReport } from "../model.ts";
import { searchSupplementalCities } from "../supplemental-cities.ts";
import { searchWorldWeatherCities } from "../world-cities.ts";

const CITY_SEARCH_RESULT_LIMIT = 16;

export namespace GetWeather {
	export type RequestType = { city: City };
	export type ResponseType = WeatherReport;
}

const getWeatherQuery = query(
	async ({ city }: GetWeather.RequestType): Promise<GetWeather.ResponseType> => fetchWeather(city),
	"weather:get",
);

export const GetWeather = {
	Query: getWeatherQuery,
	Revalidate: (request: GetWeather.RequestType) => revalidate(getWeatherQuery.keyFor(request)),
};

export namespace SearchCities {
	export type RequestType = { query: string };
	export type ResponseType = City[];
}

export const SearchCities = {
	Query: ({ query: value }: SearchCities.RequestType): SearchCities.ResponseType => {
		return [
			...searchSupplementalCities(value),
			...searchChinaCities(value, CITY_SEARCH_RESULT_LIMIT),
			...searchWorldWeatherCities(value, CITY_SEARCH_RESULT_LIMIT),
		].slice(0, CITY_SEARCH_RESULT_LIMIT);
	},
};
