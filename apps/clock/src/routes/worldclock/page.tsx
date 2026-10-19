import { useNavigate } from "@sos/app-clock/router.api.ts";
import { defineRoute } from "@sos/router";
import { TitleBar } from "@sos/ui";
import { createMemo, Show } from "solid-js";
import { useTimeFormat } from "../../components/TimeFormatProvider";
import { useWorldClock } from "../../components/WorldClockProvider";
import ClockPageDescription from "../_components/ClockPageDescription";
import ClockPageHeader from "../_components/ClockPageHeader";
import AddCitySheet from "./_components/AddCity/AddCitySheet";
import LocalTime from "./_components/LocalTime";
import WorldTimeList from "./_components/WorldTimeList";
import { MAX_WORLD_CLOCKS } from "./_utils/cities";
import { formatLocalDate } from "./_utils/time";
import classes from "./page.module.scss";

export const route = defineRoute("/worldclock").withTypes<{
	search: { addCity?: "" };
	state: { addCityHistoryEntry?: true };
}>();

declare module "@sos/app-clock/router.api.ts" {
	interface ClockRouteRegistry {
		worldClock: typeof route;
	}
}

export default function WorldClockPage() {
	const timeFormat = useTimeFormat();
	const worldClock = useWorldClock();
	const navigate = useNavigate();
	const minute = createMemo(() => Math.floor(worldClock.now() / 60_000));

	return (
		<main>
			<ClockPageHeader>
				<TitleBar
					title="世界时钟"
					shadow={false}
					// 编辑功能暂不接入，保留正常外观和按下状态。
					startSection={
						<button type="button" class={classes.edit} aria-label="编辑" aria-disabled="true" />
					}
					endSection={
						<button
							type="button"
							class={classes.add}
							aria-label="添加城市"
							disabled={worldClock.cities().length >= MAX_WORLD_CLOCKS}
							onClick={() =>
								navigate(
									{ to: "/worldclock", search: { addCity: "" } },
									{ state: { addCityHistoryEntry: true } },
								)
							}
						/>
					}
				/>
			</ClockPageHeader>
			<ClockPageDescription>
				<LocalTime label="本地时间" date={formatLocalDate(minute() * 60_000)} />
			</ClockPageDescription>
			<WorldTimeList
				now={worldClock.now()}
				hour12={timeFormat.hour12()}
				cities={worldClock.cities()}
				onCityDelete={worldClock.removeCity}
			/>
			<Show when={worldClock.cities().length >= MAX_WORLD_CLOCKS}>
				<p role="status">最多添加 {MAX_WORLD_CLOCKS} 个城市</p>
			</Show>
			<AddCitySheet />
		</main>
	);
}
