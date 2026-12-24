import { createEffect, createSignal, type JSX } from "solid-js";
import classes from "./index.module.scss";

interface WeatherToolbarProps {
	class?: string;
	isFahrenheit: boolean;
	weatherReady: boolean;
	loading: boolean;
	onFahrenheitChange: (isFahrenheit: boolean) => void;
	onRefresh: () => void;
	onAddCity: () => void;
}

export default function WeatherToolbar(props: WeatherToolbarProps): JSX.Element {
	const [isRefreshAnimating, setIsRefreshAnimating] = createSignal(false);
	createEffect(() => {
		if (props.loading) setIsRefreshAnimating(true);
	});
	const finishRefreshAnimation = () => {
		if (!props.loading) setIsRefreshAnimating(false);
	};

	return (
		<div class={classes.layout_info} classList={props.class ? { [props.class]: true } : undefined}>
			<button
				type="button"
				class={classes.imageview_centigrade}
				aria-label="摄氏度"
				aria-pressed={!props.isFahrenheit}
				disabled={!props.weatherReady}
				onClick={() => props.onFahrenheitChange(false)}
			/>
			<button
				type="button"
				role="switch"
				class={classes.smartisan_switch}
				aria-label="使用华氏度"
				aria-checked={props.isFahrenheit}
				disabled={!props.weatherReady}
				onClick={() => props.onFahrenheitChange(!props.isFahrenheit)}
			/>
			<button
				type="button"
				class={classes.imageview_fahrenheit}
				aria-label="华氏度"
				aria-pressed={props.isFahrenheit}
				disabled={!props.weatherReady}
				onClick={() => props.onFahrenheitChange(true)}
			/>
			<button type="button" class={classes.imagebutton_list} aria-label="以列表形式显示" />
			<button
				type="button"
				class={classes.imagebutton_add}
				aria-label="添加城市"
				onClick={props.onAddCity}
			/>
			<div class={classes.cirle_layout}>
				<button
					type="button"
					class={classes.imagebutton_refresh}
					aria-label="刷新"
					disabled={props.loading}
					onClick={props.onRefresh}
				/>
				<span
					class={classes.imageView_refresh_icon}
					data-refreshing={isRefreshAnimating() ? "" : undefined}
					aria-hidden="true"
					onAnimationIteration={finishRefreshAnimation}
					onAnimationEnd={() => setIsRefreshAnimating(false)}
				/>
			</div>
		</div>
	);
}
