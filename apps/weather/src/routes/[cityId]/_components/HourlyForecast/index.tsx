import { For, Show, type JSX } from "solid-js";
import type { HourlyForecast as HourlyForecastData } from "../../../../model.ts";
import ForecastWeatherIcon, {
	type ForecastWeatherIconSource,
} from "../ForecastWeatherIcon/index.tsx";
import WeatherTempAnimView from "../WeatherTempAnimView/index.tsx";
import classes from "./index.module.scss";

interface HourlyForecastProps {
	hours: readonly HourlyForecastData[];
	isFahrenheit: boolean;
}

function HourForecastItem(props: { hour: HourlyForecastData; isFahrenheit: boolean }): JSX.Element {
	const sunEventText = () => (props.hour.sunEvent === "sunrise" ? "日出" : "日落");
	const iconSource = (): ForecastWeatherIconSource =>
		props.hour.kind === "sun-event"
			? { kind: "sun-event", sunEvent: props.hour.sunEvent }
			: { kind: "weather", weatherCode: props.hour.weatherCode, isDay: props.hour.isDay };

	return (
		<li class={classes.hourForecastItem}>
			<span class={classes.item_view_time}>{props.hour.time.slice(11, 16)}</span>
			<ForecastWeatherIcon class={classes.item_view_img} source={iconSource()} />
			<Show
				when={props.hour.sunEvent}
				fallback={
					<Show when={props.hour.kind === "weather" ? props.hour : undefined}>
						{(hour) => (
							<WeatherTempAnimView
								class={classes.item_view_tmpc}
								temperatureC={hour().temperatureC}
								isFahrenheit={props.isFahrenheit}
							/>
						)}
					</Show>
				}
			>
				<WeatherTempAnimView
					class={classes.item_view_tmpc}
					text={sunEventText()}
					isFahrenheit={props.isFahrenheit}
				/>
			</Show>
		</li>
	);
}

export default function HourlyForecast(props: HourlyForecastProps): JSX.Element {
	return (
		<div class={classes.hourForecastSection}>
			<div class={classes.hourForecastDivider} aria-hidden="true" />
			<div class={classes.content_forecast_hour_parent_view}>
				<ul class={classes.content_forecast_hour_recycler_view} aria-label="逐小时天气预报">
					<For each={props.hours}>
						{(hour) => <HourForecastItem hour={hour} isFahrenheit={props.isFahrenheit} />}
					</For>
				</ul>
			</div>
			<div class={classes.hourForecastDivider} aria-hidden="true" />
		</div>
	);
}
