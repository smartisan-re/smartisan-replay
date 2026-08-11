import { For, type JSX } from "solid-js";
import type { WeatherTheme } from "../../../../domain/weather-condition.ts";
import { useWeatherBackgroundLayers } from "../../_hooks/useWeatherBackgroundLayers.ts";
import ForecastBackgroundLayer from "./ForecastBackgroundLayer.tsx";
import classes from "./index.module.scss";

interface ForecastBackgroundProps {
	class?: string;
	theme: WeatherTheme | undefined;
}

export default function ForecastBackground(props: ForecastBackgroundProps): JSX.Element {
	const { layers, finishTransition } = useWeatherBackgroundLayers(() => props.theme, "00");

	return (
		<div
			class={classes.group_forecast_bg}
			classList={props.class ? { [props.class]: true } : undefined}
			aria-hidden="true"
		>
			<For each={layers()}>
				{(layer) => <ForecastBackgroundLayer layer={layer} onAnimationEnd={finishTransition} />}
			</For>
		</div>
	);
}
