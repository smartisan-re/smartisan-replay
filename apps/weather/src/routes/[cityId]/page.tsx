import { useNavigate, useParams } from "@sos/app-weather/router.api.ts";
import { defineRoute } from "@sos/router";
import { createMemo, createSignal, For, Show, type JSX } from "solid-js";
import { cities } from "../../city-state.ts";
import { weatherTheme, type WeatherTheme } from "../../domain/weather-condition.ts";
import { DEFAULT_CITY } from "../../preset-cities.ts";
import ForecastBackground from "./_components/ForecastBackground/index.tsx";
import WeatherCity, { type ActiveWeatherCity } from "./_components/WeatherCity/index.tsx";
import WeatherDetailsBackground from "./_components/WeatherDetailsBackground/index.tsx";
import WeatherInfoBackground from "./_components/WeatherInfoBackground/index.tsx";
import WeatherPagination from "./_components/WeatherPagination/index.tsx";
import { WeatherScrollArea } from "./_components/WeatherScrollArea/index.tsx";
import WeatherToolbar from "./_components/WeatherToolbar/index.tsx";
import classes from "./page.module.scss";

export const route = defineRoute("/:cityId").withTypes<{
	search: { addCity?: "" };
	state: { addCityHistoryEntry?: true };
}>();

declare module "@sos/app-weather/router.api.ts" {
	interface WeatherRouteRegistry {
		city: typeof route;
	}
}

export default function CityWeatherPage(): JSX.Element {
	const params = useParams("/:cityId");
	const navigate = useNavigate();
	const [isFahrenheit, setIsFahrenheit] = createSignal(false);
	const [activeTheme, setActiveTheme] = createSignal<WeatherTheme>();
	const [activeWeather, setActiveWeather] = createSignal<ActiveWeatherCity>();
	const city = createMemo(
		() => cities().find((candidate) => candidate.id === params.cityId) ?? DEFAULT_CITY,
	);
	const currentCityIndex = createMemo(() =>
		Math.max(
			cities().findIndex((candidate) => candidate.id === city().id),
			0,
		),
	);
	const currentWeather = createMemo(() => {
		const weather = activeWeather();
		return weather?.city.id === city().id ? weather : undefined;
	});
	const updateActiveWeather = (weather: ActiveWeatherCity) => {
		setActiveWeather(weather);
		if (weather.report) setActiveTheme(weatherTheme(weather.report.current.weatherCode));
	};
	const addCity = (cityId: string) =>
		navigate(
			{
				to: "/:cityId",
				params: { cityId },
				search: { addCity: "" },
			},
			{ state: { addCityHistoryEntry: true } },
		);
	const selectCity = (cityId: string) => {
		navigate({ to: "/:cityId", params: { cityId } }, { replace: true });
	};

	return (
		<main class={classes.root} data-weather-theme={activeTheme() ?? "000"}>
			<ForecastBackground class={classes.pageBackground} theme={activeTheme()} />
			<WeatherInfoBackground class={classes.summaryBackground} theme={activeTheme() ?? "000"} />
			<WeatherDetailsBackground class={classes.detailsBackground} theme={activeTheme() ?? "000"} />
			<WeatherScrollArea.Root
				class={classes.group_container}
				value={city().id}
				onValueChange={selectCity}
			>
				<For each={cities()}>
					{(candidate, index) => {
						const active = () => index() === currentCityIndex();
						const mounted = () => Math.abs(index() - currentCityIndex()) <= 1;

						return (
							<WeatherScrollArea.Item value={candidate.id}>
								<Show when={mounted()}>
									<WeatherCity
										city={candidate}
										active={active()}
										isFahrenheit={isFahrenheit()}
										onActiveWeatherChange={updateActiveWeather}
									/>
								</Show>
							</WeatherScrollArea.Item>
						);
					}}
				</For>
			</WeatherScrollArea.Root>
			<div class={classes.cityname_line} aria-hidden="true" />
			<WeatherToolbar
				class={classes.layout_info}
				isFahrenheit={isFahrenheit()}
				weatherReady={currentWeather()?.report !== undefined}
				loading={currentWeather()?.loading ?? false}
				onFahrenheitChange={setIsFahrenheit}
				onRefresh={() =>
					void currentWeather()
						?.refresh()
						.catch(() => undefined)
				}
				onAddCity={() => addCity(city().id)}
			/>
			<WeatherPagination
				class={classes.indicate}
				cities={cities()}
				value={city().id}
				onValueChange={selectCity}
			/>
		</main>
	);
}
