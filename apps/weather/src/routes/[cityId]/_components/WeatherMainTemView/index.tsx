import {
	createEffect,
	createMemo,
	createSignal,
	For,
	on,
	onCleanup,
	Show,
	type JSX,
} from "solid-js";
import { celsiusToFahrenheit } from "../../../../domain/temperature.ts";
import classes from "./index.module.scss";

const mainDigitClasses = [classes.real_num_1, classes.real_num_2, classes.real_num_3] as const;
const scrollDigitClasses = [
	classes.imageview_temp_scroll_num1,
	classes.imageview_temp_scroll_num2,
	classes.imageview_temp_scroll_num3,
] as const;

interface TemperaturePair {
	celsius: number;
	fahrenheit: number;
}

interface TemperatureFrameProps {
	value: number;
	blurLevel?: 1 | 2;
	unit?: "c" | "f" | "spacer";
	settled?: boolean;
}

interface WeatherMainTemViewProps {
	temperatureC: number;
	isFahrenheit: boolean;
}

function getTemperaturePair(temperatureC: number): TemperaturePair {
	return {
		celsius: Math.round(temperatureC),
		fahrenheit: Math.round(celsiusToFahrenheit(temperatureC)),
	};
}

function getDigits(value: number, classNames: readonly (string | undefined)[]) {
	const digits = String(Math.abs(value)).split("");
	const firstSlot = classNames.length - digits.length;
	return digits.map((digit, index) => ({ digit, className: classNames[firstSlot + index] }));
}

function TemperatureFrame(props: TemperatureFrameProps): JSX.Element {
	const digitClasses = () =>
		props.blurLevel === undefined ? mainDigitClasses : scrollDigitClasses;
	const digits = createMemo(() => getDigits(props.value, digitClasses()));

	return (
		<div
			class={
				props.blurLevel === undefined ? classes.real_temp_view_group : classes.itemTempScrollNum
			}
			data-reel-hidden={props.settled ? "" : undefined}
		>
			<Show when={props.value < 0}>
				<span
					class={props.blurLevel === undefined ? classes.real_sign : classes.textview_temp_sign}
					data-blur-level={props.blurLevel}
					aria-hidden="true"
				/>
			</Show>
			<For each={digits()}>
				{({ digit, className }) => (
					<span
						class={className}
						data-digit={digit}
						data-blur-level={props.blurLevel}
						aria-hidden="true"
					/>
				)}
			</For>
			<Show when={props.unit !== undefined}>
				<span
					class={classes.imageView_temptype}
					data-unit={props.unit === "f" ? "f" : "c"}
					data-spacer={props.unit === "spacer" ? "" : undefined}
					aria-hidden="true"
				/>
			</Show>
		</div>
	);
}

function BlurryTemperature(props: { value: number }): JSX.Element {
	const digitCount = createMemo(() => {
		const absoluteValue = Math.abs(props.value);
		if (Math.floor(absoluteValue / 100) > 0) return 3;
		if (Math.floor((absoluteValue % 100) / 10) > 0) return 2;
		return 1;
	});

	return (
		<span class={classes.blurryTemperature} data-digit-count={digitCount()} aria-hidden="true" />
	);
}

export default function WeatherMainTemView(props: WeatherMainTemViewProps): JSX.Element {
	const pair = createMemo(() => getTemperaturePair(props.temperatureC));
	const [settledFahrenheit, setSettledFahrenheit] = createSignal(props.isFahrenheit);
	const [animating, setAnimating] = createSignal(false);
	const reelValues = createMemo(() => {
		const { celsius, fahrenheit } = pair();
		const direction = Math.sign(fahrenheit - celsius);
		return {
			nearCelsius1: celsius + direction,
			nearCelsius2: celsius + direction * 2,
			nearFahrenheit2: fahrenheit - direction * 2,
			nearFahrenheit1: fahrenheit - direction,
		};
	});

	let finishFrame: number | undefined;

	function finishTransition() {
		finishFrame = undefined;
		setSettledFahrenheit(props.isFahrenheit);
		setAnimating(false);
	}

	function handleTransitionEnd(event: TransitionEvent & { currentTarget: HTMLDivElement }) {
		if (event.target !== event.currentTarget || event.propertyName !== "transform") return;
		const endedAtFahrenheit = event.currentTarget.dataset.targetUnit === "f";
		if (endedAtFahrenheit !== props.isFahrenheit) return;
		if (finishFrame !== undefined) cancelAnimationFrame(finishFrame);
		finishFrame = requestAnimationFrame(finishTransition);
	}

	function startTransition(fahrenheit: boolean) {
		if (finishFrame !== undefined) cancelAnimationFrame(finishFrame);
		finishFrame = undefined;
		const { celsius, fahrenheit: fahrenheitValue } = pair();
		if (Math.abs(fahrenheitValue - celsius) < 2) {
			setAnimating(false);
			setSettledFahrenheit(fahrenheit);
			return;
		}

		setAnimating(true);
	}

	createEffect(on(() => props.isFahrenheit, startTransition, { defer: true }));

	createEffect(
		on(
			() => props.temperatureC,
			() => {
				if (!animating()) return;
				if (finishFrame !== undefined) cancelAnimationFrame(finishFrame);
				finishTransition();
			},
			{ defer: true },
		),
	);

	onCleanup(() => {
		if (finishFrame !== undefined) cancelAnimationFrame(finishFrame);
	});

	return (
		<div
			class={classes.weather_temp_anim}
			data-animating={animating() ? "" : undefined}
			role="img"
			aria-label={`${props.isFahrenheit ? pair().fahrenheit : pair().celsius}${props.isFahrenheit ? "华氏度" : "摄氏度"}`}
		>
			<TemperatureFrame
				value={settledFahrenheit() ? pair().fahrenheit : pair().celsius}
				unit={settledFahrenheit() ? "f" : "c"}
				settled={animating()}
			/>
			<div
				class={classes.linearlayout_temp_value}
				data-animating={animating() ? "" : undefined}
				aria-hidden="true"
			>
				<div
					class={classes.temperatureTrack}
					data-target-unit={props.isFahrenheit ? "f" : "c"}
					onTransitionEnd={handleTransitionEnd}
				>
					<TemperatureFrame value={pair().celsius} unit="spacer" />
					<TemperatureFrame value={reelValues().nearCelsius1} blurLevel={1} />
					<TemperatureFrame value={reelValues().nearCelsius2} blurLevel={2} />
					<BlurryTemperature value={reelValues().nearCelsius2} />
					<BlurryTemperature value={reelValues().nearFahrenheit2} />
					<TemperatureFrame value={reelValues().nearFahrenheit2} blurLevel={2} />
					<TemperatureFrame value={reelValues().nearFahrenheit1} blurLevel={1} />
					<TemperatureFrame value={pair().fahrenheit} unit="spacer" />
				</div>
			</div>
		</div>
	);
}
