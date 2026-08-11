import { For, type JSX } from "solid-js";
import type { DailyForecast as DailyForecastData } from "../../../../model.ts";
import { forecastDateLabel } from "../../_utils/forecast-date.ts";
import ForecastWeatherIcon from "../ForecastWeatherIcon/index.tsx";
import WeatherTempAnimView from "../WeatherTempAnimView/index.tsx";
import classes from "./index.module.scss";

interface DailyForecastProps {
	days: readonly DailyForecastData[];
	isFahrenheit: boolean;
}

export default function DailyForecast(props: DailyForecastProps): JSX.Element {
	return (
		<ul class={classes.lv_group} aria-label="未来天气预报">
			<For each={props.days}>
				{(day) => (
					<li class={classes.dailyForecastItem}>
						<span class={classes.forecast_day}>{forecastDateLabel(day.date)}</span>
						<ForecastWeatherIcon
							class={classes.forecast_img}
							source={{ kind: "weather", weatherCode: day.weatherCode, isDay: true }}
						/>
						<WeatherTempAnimView
							class={classes.forecast_lowtmpc}
							label="最低温度"
							temperatureC={day.minimumC}
							isFahrenheit={props.isFahrenheit}
						/>
						<WeatherTempAnimView
							class={classes.forecast_hightmpc}
							label="最高温度"
							temperatureC={day.maximumC}
							isFahrenheit={props.isFahrenheit}
						/>
					</li>
				)}
			</For>
		</ul>
	);
}
