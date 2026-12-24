import { type Accessor, createEffect, createSignal, on } from "solid-js";
import type { WeatherTheme } from "../../../domain/weather-condition.ts";

export interface WeatherBackgroundLayerState {
	id: number;
	theme: WeatherTheme;
	entering: boolean;
}

export function useWeatherBackgroundLayers(
	theme: Accessor<WeatherTheme | undefined>,
	fallbackTheme: WeatherTheme,
) {
	let nextLayerId = 1;
	let hasResolvedTheme = theme() !== undefined;
	const [layers, setLayers] = createSignal<WeatherBackgroundLayerState[]>([
		{ id: 0, theme: theme() ?? fallbackTheme, entering: false },
	]);

	createEffect(
		on(theme, (nextTheme) => {
			if (nextTheme === undefined) return;
			setLayers((currentLayers) => {
				if (currentLayers.at(-1)?.theme === nextTheme) {
					hasResolvedTheme = true;
					return currentLayers;
				}
				const nextLayer = { id: nextLayerId++, theme: nextTheme, entering: hasResolvedTheme };
				hasResolvedTheme = true;
				return nextLayer.entering ? [...currentLayers, nextLayer] : [nextLayer];
			});
		}),
	);

	const finishTransition = (layerId: number) => {
		setLayers((currentLayers) => {
			const finishedLayerIndex = currentLayers.findIndex((layer) => layer.id === layerId);
			return finishedLayerIndex > 0 ? currentLayers.slice(finishedLayerIndex) : currentLayers;
		});
	};

	return { layers, finishTransition };
}
