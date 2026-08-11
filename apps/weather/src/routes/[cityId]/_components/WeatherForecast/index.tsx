import { createEffect, onCleanup, onMount, Show, type JSX } from "solid-js";
import type { WeatherReport } from "../../../../model.ts";
import { weekdayLabel } from "../../_utils/forecast-date.ts";
import DailyForecast from "../DailyForecast/index.tsx";
import HourlyForecast from "../HourlyForecast/index.tsx";
import WeatherMetrics from "../WeatherMetrics/index.tsx";
import WeatherTempAnimView from "../WeatherTempAnimView/index.tsx";
import classes from "./index.module.scss";

interface WeatherForecastProps {
	class?: string;
	report: WeatherReport | undefined;
	isFahrenheit: boolean;
}

export default function WeatherForecast(props: WeatherForecastProps): JSX.Element {
	let forecastContent!: HTMLDivElement;
	const updateFadingEdges = () => {
		const maximumScrollTop = forecastContent.scrollHeight - forecastContent.clientHeight;
		forecastContent.toggleAttribute("data-can-scroll-up", forecastContent.scrollTop > 0.5);
		forecastContent.toggleAttribute(
			"data-can-scroll-down",
			maximumScrollTop - forecastContent.scrollTop > 0.5,
		);
	};

	createEffect(() => {
		const report = props.report;
		queueMicrotask(() => {
			if (report === props.report) updateFadingEdges();
		});
	});

	onMount(() => {
		const resizeObserver = new ResizeObserver(updateFadingEdges);
		resizeObserver.observe(forecastContent);
		updateFadingEdges();
		onCleanup(() => resizeObserver.disconnect());
	});

	return (
		<div
			class={classes.forecastContentFrame}
			classList={props.class ? { [props.class]: true } : undefined}
		>
			<div
				ref={(element) => (forecastContent = element)}
				class={classes.forecast_content}
				data-weather-scroll-fade
				onScroll={updateFadingEdges}
			>
				<Show when={props.report}>
					{(report) => (
						<>
							<div class={classes.contentHeader}>
								<div class={classes.contentDay}>
									<span class={classes.content_week}>{weekdayLabel(report().today.date)}</span>
									<span class={classes.content_today}>今天</span>
								</div>
								<WeatherTempAnimView
									class={classes.content_tmp_lowc}
									label="最低温度"
									temperatureC={report().today.minimumC}
									isFahrenheit={props.isFahrenheit}
								/>
								<WeatherTempAnimView
									class={classes.content_tmp_highc}
									label="最高温度"
									temperatureC={report().today.maximumC}
									isFahrenheit={props.isFahrenheit}
								/>
							</div>
							<HourlyForecast hours={report().hourly} isFahrenheit={props.isFahrenheit} />
							<DailyForecast days={report().daily.slice(1)} isFahrenheit={props.isFahrenheit} />
							<WeatherMetrics report={report()} isFahrenheit={props.isFahrenheit} />
							<div class={classes.dataSourceDivider} aria-hidden="true" />
							<p class={classes.weatherDataSource}>
								相关气象数据来自
								<a
									class={classes.content_lable}
									href="https://open-meteo.com/"
									target="_blank"
									rel="noreferrer"
									aria-label="天气数据提供方 Open-Meteo"
								>
									Open-Meteo
								</a>
								<span class={classes.dataSourceSeparator}>&amp;</span>
								<a
									class={classes.content_lable}
									href="https://confluence.ecmwf.int/spaces/CKB/pages/202173092/CAMS+Regional+European+air+quality+analysis+and+forecast+data+documentation"
									target="_blank"
									rel="noreferrer"
									aria-label="空气质量数据提供方 CAMS ENSEMBLE"
								>
									CAMS ENSEMBLE
								</a>
							</p>
						</>
					)}
				</Show>
			</div>
		</div>
	);
}
