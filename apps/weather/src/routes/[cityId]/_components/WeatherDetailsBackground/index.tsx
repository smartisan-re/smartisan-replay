import { For, type JSX } from "solid-js";
import type { WeatherTheme } from "../../../../domain/weather-condition.ts";
import { useWeatherBackgroundLayers } from "../../_hooks/useWeatherBackgroundLayers.ts";
import classes from "./index.module.scss";
import WeatherDetailsBackgroundLayer from "./WeatherDetailsBackgroundLayer.tsx";

interface WeatherDetailsBackgroundProps {
	class?: string;
	theme: WeatherTheme;
}

export default function WeatherDetailsBackground(
	props: WeatherDetailsBackgroundProps,
): JSX.Element {
	const { layers, finishTransition } = useWeatherBackgroundLayers(() => props.theme, "00");

	return (
		<div
			class={classes.group_bottom}
			classList={props.class ? { [props.class]: true } : undefined}
			aria-hidden="true"
		>
			<For each={layers()}>
				{(layer) => (
					<WeatherDetailsBackgroundLayer layer={layer} onAnimationEnd={finishTransition} />
				)}
			</For>
		</div>
	);
}
