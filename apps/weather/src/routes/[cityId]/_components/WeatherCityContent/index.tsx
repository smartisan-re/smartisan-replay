import { createMemo, type JSX } from "solid-js";
import { getCityParentRegion } from "../../../../city-display.ts";
import type { City, WeatherReport } from "../../../../model.ts";
import layoutClasses from "../../page.module.scss";
import WeatherForecast from "../WeatherForecast";
import WeatherSummary from "../WeatherSummary";
import classes from "./index.module.scss";

interface WeatherCityContentProps {
	city: City;
	report: WeatherReport | undefined;
	loadFailed: boolean;
	isFahrenheit: boolean;
}

function formatCityTitle(city: City): string {
	const name = city.name.trim();
	const parentRegion = getCityParentRegion(city);
	return parentRegion ? `${name} - ${parentRegion}` : name;
}

export default function WeatherCityContent(props: WeatherCityContentProps): JSX.Element {
	const displayedCity = createMemo(() => props.report?.city ?? props.city);

	return (
		<div class={classes.mainlayout} classList={{ [layoutClasses.cityPage!]: true }}>
			<h1 class={classes.textview_cityname} data-weather-scroll-fade tabIndex={0}>
				{formatCityTitle(displayedCity())}
			</h1>
			<WeatherSummary
				class={layoutClasses.summaryFrame}
				report={props.report}
				loadFailed={props.loadFailed}
				isFahrenheit={props.isFahrenheit}
			/>
			<WeatherForecast
				class={layoutClasses.forecastFrame}
				report={props.report}
				isFahrenheit={props.isFahrenheit}
			/>
		</div>
	);
}
