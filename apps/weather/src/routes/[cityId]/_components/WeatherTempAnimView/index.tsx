import { createEffect, createSignal, type JSX } from "solid-js";
import { celsiusToFahrenheit } from "../../../../domain/temperature.ts";
import classes from "./index.module.scss";

interface WeatherTempAnimViewSharedProps {
	class?: string;
	isFahrenheit: boolean;
	text?: string;
}

interface WeatherTempAnimViewTemperatureProps extends WeatherTempAnimViewSharedProps {
	temperatureC: number;
	label?: string;
	text?: never;
	showUnit?: boolean;
	conversion?: "absolute" | "difference";
}

interface WeatherTempAnimViewTextProps extends WeatherTempAnimViewSharedProps {
	temperatureC?: never;
	text: string;
	showUnit?: never;
	conversion?: never;
}

type WeatherTempAnimViewProps = WeatherTempAnimViewTemperatureProps | WeatherTempAnimViewTextProps;

type TemperatureTransition = "c2f" | "f2c";

export default function WeatherTempAnimView(props: WeatherTempAnimViewProps): JSX.Element {
	const [transition, setTransition] = createSignal<TemperatureTransition>();
	let previousIsFahrenheit = props.isFahrenheit;

	createEffect(() => {
		const isFahrenheit = props.isFahrenheit;
		if (isFahrenheit === previousIsFahrenheit) return;
		setTransition(isFahrenheit ? "c2f" : "f2c");
		previousIsFahrenheit = isFahrenheit;
	});

	const temperatureValue = (unit: "c" | "f") => {
		if (props.text !== undefined) return props.text;
		const temperature =
			unit === "c"
				? props.temperatureC
				: props.conversion === "difference"
					? (props.temperatureC * 9) / 5
					: celsiusToFahrenheit(props.temperatureC);
		return String(Math.round(temperature));
	};
	const formatTemperature = (unit: "c" | "f") =>
		props.text ?? `${temperatureValue(unit)}°${props.showUnit ? unit.toUpperCase() : ""}`;
	const accessibleText = () =>
		props.text !== undefined
			? props.text
			: `${props.label ? `${props.label}：` : ""}${temperatureValue(props.isFahrenheit ? "f" : "c")}${props.isFahrenheit ? "华氏度" : "摄氏度"}`;
	const finishTransition = (event: AnimationEvent & { currentTarget: HTMLSpanElement }) => {
		const activeUnit = props.isFahrenheit ? "f" : "c";
		if (event.currentTarget.dataset.temperatureUnit === activeUnit) {
			setTransition(undefined);
		}
	};

	return (
		<span
			class={classes.weatherTempAnimView}
			classList={props.class ? { [props.class]: true } : undefined}
			data-displayed-unit={props.isFahrenheit ? "f" : "c"}
			data-transition={transition()}
		>
			<span class={classes.accessibleText}>{accessibleText()}</span>
			<span
				class={classes.temperatureLayer}
				data-temperature-unit="c"
				aria-hidden="true"
				onAnimationEnd={finishTransition}
			>
				{formatTemperature("c")}
			</span>
			<span
				class={classes.temperatureLayer}
				data-temperature-unit="f"
				aria-hidden="true"
				onAnimationEnd={finishTransition}
			>
				{formatTemperature("f")}
			</span>
		</span>
	);
}
