import type { JSX } from "solid-js";
import { weatherCondition, weatherLabel } from "../../../../domain/weather-condition.ts";
import type { SunEvent } from "../../../../model.ts";
import classes from "./index.module.scss";

const SUN_EVENT_LABELS: Readonly<Record<SunEvent, string>> = {
	sunrise: "日出",
	sunset: "日落",
};

export type ForecastWeatherIconSource =
	| { kind: "weather"; weatherCode: number; isDay: boolean }
	| { kind: "sun-event"; sunEvent: SunEvent };

interface ForecastWeatherIconProps {
	class?: string;
	source: ForecastWeatherIconSource;
}

export default function ForecastWeatherIcon(props: ForecastWeatherIconProps): JSX.Element {
	const presentation = () => {
		if (props.source.kind === "sun-event") {
			return { label: SUN_EVENT_LABELS[props.source.sunEvent], condition: props.source.sunEvent };
		}
		return {
			label: weatherLabel(props.source.weatherCode),
			condition: weatherCondition(props.source.weatherCode),
		};
	};

	return (
		<span
			class={classes.weatherIcon}
			classList={props.class === undefined ? {} : { [props.class]: true }}
			data-condition={presentation().condition}
			data-period={
				props.source.kind === "weather" ? (props.source.isDay ? "day" : "night") : undefined
			}
			role="img"
			aria-label={presentation().label}
			title={presentation().label}
		/>
	);
}
