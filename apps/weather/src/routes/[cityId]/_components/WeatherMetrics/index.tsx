import { createMemo, For, Show, type JSX } from "solid-js";
import {
	pollutantGrade,
	pollutantGradeLabel,
	pollutantValue,
} from "../../../../domain/air-quality.ts";
import { beaufortLevel, uvLevel, windDirectionLabel } from "../../../../domain/weather-metrics.ts";
import type { WeatherReport } from "../../../../model.ts";
import WeatherTempAnimView from "../WeatherTempAnimView/index.tsx";
import classes from "./index.module.scss";

interface WeatherMetricsProps {
	report: WeatherReport;
	isFahrenheit: boolean;
}

export default function WeatherMetrics(props: WeatherMetricsProps): JSX.Element {
	const temperatureComparison = createMemo(() => {
		const differenceC = props.report.current.temperatureChangeFromYesterdayC;
		if (differenceC === null) return { label: "比昨天高", fallback: "--" };
		// 是否相同始终按摄氏度判断，不随显示单位变化。
		if (Math.round(Math.abs(differenceC)) === 0) {
			return { label: "温度与昨天一样", fallback: "" };
		}
		return {
			label: differenceC < 0 ? "比昨天低" : "比昨天高",
			temperatureDifferenceC: Math.abs(differenceC),
		};
	});
	const pollutants = () =>
		[
			{ label: "PM10", pollutant: "pm10", value: props.report.airQuality.pm10 },
			{ label: "PM2.5", pollutant: "pm2_5", value: props.report.airQuality.pm2_5 },
			{ label: "NO₂", pollutant: "no2", value: props.report.airQuality.no2 },
			{ label: "O₃", pollutant: "o3", value: props.report.airQuality.o3 },
			{ label: "SO₂", pollutant: "so2", value: props.report.airQuality.so2 },
			{ label: "CO", pollutant: "co", value: props.report.airQuality.co },
		] as const;

	return (
		<>
			<div class={classes.metricDivider} aria-hidden="true" />
			<div class={classes.metricRow}>
				<div class={classes.metricCellLeft}>
					<span class={classes.lable1}>相对湿度</span>
					<span class={classes.lable1_content_c}>
						{Math.round(props.report.current.relativeHumidity)}%
					</span>
				</div>
				<div class={classes.metricCellRight}>
					<span class={classes.lable2}>
						{windDirectionLabel(props.report.current.windDirectionDegrees)}风
					</span>
					<span class={classes.lable2_content_c}>
						{beaufortLevel(props.report.current.windSpeedKmh)}级
					</span>
				</div>
			</div>
			<div class={classes.metricRow}>
				<div class={classes.metricCellLeft}>
					<span class={classes.lable1}>体感温度</span>
					<WeatherTempAnimView
						class={classes.lable1_content_c}
						temperatureC={props.report.current.apparentTemperatureC}
						isFahrenheit={props.isFahrenheit}
						showUnit
					/>
				</div>
				<div class={classes.metricCellRight}>
					<span class={classes.lable2}>{temperatureComparison().label}</span>
					<Show
						when={temperatureComparison().temperatureDifferenceC}
						fallback={
							<span class={classes.lable2_content_c}>{temperatureComparison().fallback}</span>
						}
					>
						{(temperatureDifferenceC) => (
							<WeatherTempAnimView
								class={classes.lable2_content_c}
								temperatureC={temperatureDifferenceC()}
								isFahrenheit={props.isFahrenheit}
								showUnit
								conversion="difference"
							/>
						)}
					</Show>
				</div>
			</div>
			<div class={classes.metricRow}>
				<div class={classes.metricCellLeft}>
					<span class={classes.lable1}>紫外线辐射</span>
					<span class={classes.lable1_content_c}>{uvLevel(props.report.current.uvIndex)}</span>
				</div>
				<div class={classes.metricCellRight}>
					<span class={classes.lable2}>过敏指数</span>
					<span class={classes.lable2_content_c}>--</span>
				</div>
			</div>
			<div class={classes.metricDivider} aria-hidden="true" />
			<ul class={classes.pollutants} aria-label="空气污染物">
				<For each={pollutants()}>
					{(item) => (
						<li class={classes.pollutantCell}>
							<span
								class={classes.pollutantGrade}
								data-grade={pollutantGrade(item.pollutant, item.value)}
								role="img"
								aria-label={`${item.label}：${pollutantGradeLabel(item.pollutant, item.value)}`}
								title={`${item.label}：${pollutantGradeLabel(item.pollutant, item.value)}`}
							/>
							<span class={classes.pollutantLabel}>{item.label}</span>
							<span class={classes.pollutantValue}>
								{pollutantValue(item.pollutant, item.value)}
							</span>
						</li>
					)}
				</For>
			</ul>
		</>
	);
}
