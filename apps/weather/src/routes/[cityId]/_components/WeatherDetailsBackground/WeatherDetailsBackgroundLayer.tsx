import type { JSX } from "solid-js";
import type { WeatherBackgroundLayerState } from "../../_hooks/useWeatherBackgroundLayers.ts";
import classes from "./index.module.scss";

interface WeatherDetailsBackgroundLayerProps {
	layer: WeatherBackgroundLayerState;
	onAnimationEnd: (layerId: number) => void;
}

export default function WeatherDetailsBackgroundLayer(
	props: WeatherDetailsBackgroundLayerProps,
): JSX.Element {
	return (
		<div
			class={classes.weatherDetailsBackgroundLayer}
			data-theme={props.layer.theme}
			data-entering={props.layer.entering ? "" : undefined}
			onAnimationEnd={(event) => {
				if (event.target === event.currentTarget) props.onAnimationEnd(props.layer.id);
			}}
		/>
	);
}
