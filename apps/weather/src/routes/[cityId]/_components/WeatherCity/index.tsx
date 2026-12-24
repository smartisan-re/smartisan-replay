import { createEffect, createMemo, createResource, type JSX } from "solid-js";
import type { City, WeatherReport } from "../../../../model.ts";
import { Services } from "../../../../services/index.ts";
import WeatherCityContent from "../WeatherCityContent/index.tsx";

export interface ActiveWeatherCity {
	city: City;
	report: WeatherReport | undefined;
	loading: boolean;
	refresh: () => Promise<void>;
}

interface WeatherCityProps {
	city: City;
	active: boolean;
	isFahrenheit: boolean;
	onActiveWeatherChange: (weather: ActiveWeatherCity) => void;
}

export default function WeatherCity(props: WeatherCityProps): JSX.Element {
	const [weather, { refetch }] = createResource(
		() => props.city,
		(currentCity) => Services.GetWeather.Query({ city: currentCity }),
	);
	const report = createMemo<WeatherReport | undefined>((previousReport) => {
		if (weather.state === "ready" || weather.state === "refreshing") return weather();
		return weather.state === "errored" ? previousReport : undefined;
	});
	const refresh = async () => {
		await Services.GetWeather.Revalidate({ city: props.city });
		await refetch();
	};

	createEffect(() => {
		if (!props.active) return;
		props.onActiveWeatherChange({
			city: props.city,
			report: report(),
			loading: weather.loading,
			refresh,
		});
	});

	return (
		<WeatherCityContent
			city={props.city}
			report={report()}
			loadFailed={weather.state === "errored"}
			isFahrenheit={props.isFahrenheit}
		/>
	);
}
