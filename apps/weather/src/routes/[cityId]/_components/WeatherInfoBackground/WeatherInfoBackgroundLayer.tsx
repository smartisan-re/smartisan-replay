import type { JSX } from "solid-js";
import type { WeatherBackgroundLayerState } from "../../_hooks/useWeatherBackgroundLayers.ts";
import classes from "./index.module.scss";

interface WeatherInfoBackgroundLayerProps {
	layer: WeatherBackgroundLayerState;
	onAnimationEnd: (layerId: number) => void;
}

export default function WeatherInfoBackgroundLayer(
	props: WeatherInfoBackgroundLayerProps,
): JSX.Element {
	return (
		<div
			class={classes.weatherInfoBackgroundLayer}
			data-theme={props.layer.theme}
			data-entering={props.layer.entering ? "" : undefined}
			onAnimationEnd={(event) => {
				if (event.target === event.currentTarget) props.onAnimationEnd(props.layer.id);
			}}
		/>
	);
}
