import { For, type JSX } from "solid-js";
import type { WeatherTheme } from "../../../../domain/weather-condition.ts";
import { useWeatherBackgroundLayers } from "../../_hooks/useWeatherBackgroundLayers.ts";
import classes from "./index.module.scss";
import WeatherInfoBackgroundLayer from "./WeatherInfoBackgroundLayer.tsx";

interface WeatherInfoBackgroundProps {
	class?: string;
	theme: WeatherTheme;
}

export default function WeatherInfoBackground(props: WeatherInfoBackgroundProps): JSX.Element {
	const { layers, finishTransition } = useWeatherBackgroundLayers(() => props.theme, "000");

	return (
		<div
			class={classes.viewgroup_topbox_bg}
			classList={props.class ? { [props.class]: true } : undefined}
			aria-hidden="true"
		>
			<For each={layers()}>
				{(layer) => <WeatherInfoBackgroundLayer layer={layer} onAnimationEnd={finishTransition} />}
			</For>
		</div>
	);
}
