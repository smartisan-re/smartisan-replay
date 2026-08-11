import { createMemo, createSignal, onCleanup, onMount, Show, type JSX } from "solid-js";
import { aqiLevel } from "../../../../domain/air-quality.ts";
import { weatherLabel, weatherTheme } from "../../../../domain/weather-condition.ts";
import type { WeatherReport } from "../../../../model.ts";
import WeatherMainTemView from "../WeatherMainTemView";
import classes from "./index.module.scss";

// mock 数据
const WEATHER_ALERTS = [
	"雷雨大风黄色预警：预计未来6小时将出现雷雨大风天气，请注意防范。",
	"暴雨蓝色预警：局地将出现短时强降水，请注意出行安全。",
] as const;

interface WeatherSummaryProps {
	class?: string;
	report: WeatherReport | undefined;
	loadFailed: boolean;
	isFahrenheit: boolean;
}

export default function WeatherSummary(props: WeatherSummaryProps): JSX.Element {
	const [alertIndex, setAlertIndex] = createSignal(0);
	const [previousAlertIndex, setPreviousAlertIndex] = createSignal<number>();

	onMount(() => {
		let transitionTimer: number | undefined;
		const flipTimer = window.setInterval(() => {
			setPreviousAlertIndex(alertIndex());
			setAlertIndex((index) => (index + 1) % WEATHER_ALERTS.length);
			window.clearTimeout(transitionTimer);
			transitionTimer = window.setTimeout(() => setPreviousAlertIndex(undefined), 1000);
		}, 3500);

		onCleanup(() => {
			window.clearInterval(flipTimer);
			window.clearTimeout(transitionTimer);
		});
	});

	const airQuality = createMemo(() => props.report?.airQuality.aqi);
	const updateTime = createMemo(() => {
		const observedAt = props.report?.observedAt;
		if (observedAt === undefined) return "--";
		return `${observedAt.slice(5, 10).replace("-", "/")} ${observedAt.slice(11, 16)}`;
	});

	return (
		<div class={classes.topBoxFrame} classList={props.class ? { [props.class]: true } : undefined}>
			<div
				class={classes.viewgroup_topbox}
				data-weather-scroll-fade
				hidden={props.report === undefined}
			>
				<WeatherMainTemView
					temperatureC={props.report?.current.temperatureC ?? 0}
					isFahrenheit={props.isFahrenheit}
				/>
				<div class={classes.relativelayout_desc_text}>
					<span class={classes.textview_weather_text}>
						{weatherLabel(props.report?.current.weatherCode ?? -1)}
					</span>
					<Show when={airQuality() !== null && airQuality() !== undefined}>
						<span class={classes.textview_weather_aqi_text}>
							空气质量&nbsp;{Math.round(airQuality()!)}
						</span>
						<span
							class={classes.imageview_weather_des}
							data-theme={weatherTheme(props.report?.current.weatherCode)}
						>
							{aqiLevel(airQuality()!)}
						</span>
					</Show>
				</div>
				<div hidden class={classes.group_alert}>
					<span class={classes.alert_left_img} aria-hidden="true" />
					<div class={classes.textview_weather_alert_group}>
						<Show when={previousAlertIndex() !== undefined}>
							<span class={classes.alert_content} classList={{ [classes.alertLeaving!]: true }}>
								{WEATHER_ALERTS[previousAlertIndex()!]}
							</span>
						</Show>
						<span
							class={classes.alert_content}
							classList={{
								[classes.alertEntering!]: previousAlertIndex() !== undefined,
							}}
						>
							{WEATHER_ALERTS[alertIndex()]}
						</span>
					</div>
					<span class={classes.alert_right_img} aria-hidden="true" />
				</div>
				<span class={classes.textview_weather_update_time}>更新于&nbsp;{updateTime()}</span>
			</div>
			<button
				type="button"
				class={classes.imagebutton_jump_weather_forecast}
				data-weather-scroll-fade
				hidden={props.report === undefined}
			>
				查看更多
			</button>
			<Show when={props.report === undefined}>
				<div
					class={classes.empty_group_top}
					data-weather-scroll-fade
					role={props.loadFailed ? "alert" : "status"}
					aria-live="polite"
				>
					<Show when={!props.loadFailed}>
						<span class={classes.empty_progress} role="progressbar" aria-label="正在获取天气数据" />
					</Show>
					<Show when={props.loadFailed}>
						<div class={classes.empty_group}>
							<span class={classes.view_empty_alert} aria-hidden="true" />
							<span class={classes.empty_info1}>获取天气数据失败</span>
							<span class={classes.empty_info2}>请检查网络连接后点击刷新按钮重试</span>
						</div>
					</Show>
				</div>
			</Show>
		</div>
	);
}
