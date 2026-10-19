import { useNavigate } from "@sos/app-clock/router.api.ts";
import { defineRoute } from "@sos/router";
import { TitleBar } from "@sos/ui";
import clsx from "clsx";
import { createMemo, For, Show } from "solid-js";
import { useAlarm } from "../../components/AlarmProvider";
import { useTimeFormat } from "../../components/TimeFormatProvider";
import { parseAlarmTime } from "../../utils/alarm";
import { formatClockTimeParts } from "../../utils/time";
import ClockPageDescription from "../_components/ClockPageDescription";
import ClockPageHeader from "../_components/ClockPageHeader";
import AlarmSheet from "./_components/AlarmEditor/AlarmSheet";
import AlarmItem from "./_components/AlarmItem";
import { formatAlarmRemainingTime } from "./_utils/time";
import classes from "./page.module.scss";

export const route = defineRoute("/alarm").withTypes<{
	search: { addAlarm?: ""; editAlarm?: string };
	state: { alarmSheetHistoryEntry?: true };
}>();

declare module "@sos/app-clock/router.api.ts" {
	interface ClockRouteRegistry {
		alarm: typeof route;
	}
}

export default function AlarmPage() {
	const alarmClock = useAlarm();
	const timeFormat = useTimeFormat();
	const navigate = useNavigate();
	const label = createMemo(() => {
		const nextAlarm = alarmClock.nextAlarm();
		if (!nextAlarm) return "无闹钟";
		return formatAlarmRemainingTime(nextAlarm.triggerAt - alarmClock.now());
	});

	return (
		<main>
			<ClockPageHeader>
				<TitleBar
					title="闹钟"
					shadow={false}
					// 批量编辑不接入，保留正常外观和按下状态。
					startSection={
						<button
							type="button"
							class={clsx(classes.edit, alarmClock.alarms().length === 0 && classes.hidden)}
							aria-label="编辑"
							aria-disabled="true"
						/>
					}
					endSection={
						<button
							type="button"
							class={classes.add}
							aria-label="添加闹钟"
							onClick={() =>
								navigate(
									{ to: "/alarm", search: { addAlarm: "" } },
									{ state: { alarmSheetHistoryEntry: true } },
								)
							}
						/>
					}
				/>
			</ClockPageHeader>
			<ClockPageDescription>
				<p class={classes.alarmLabel}>{label()}</p>
			</ClockPageDescription>
			<Show when={alarmClock.alarms().length > 0}>
				<ul class={classes.list} aria-label="闹钟列表">
					<For each={alarmClock.alarms()}>
						{(alarm) => {
							const display = createMemo(() => {
								const { hour, minute } = parseAlarmTime(alarm.time);
								return formatClockTimeParts(hour, minute, timeFormat.hour12());
							});
							const remaining = createMemo(() =>
								alarm.enabled ? formatAlarmRemainingTime(alarm.triggerAt - alarmClock.now()) : "",
							);
							return (
								<AlarmItem
									time={display().time}
									amPm={display().amPm}
									remaining={remaining()}
									label="闹钟"
									repeat="不重复"
									checked={alarm.enabled}
									onEdit={() =>
										navigate(
											{ to: "/alarm", search: { editAlarm: alarm.id } },
											{ state: { alarmSheetHistoryEntry: true } },
										)
									}
									onDelete={() => alarmClock.removeAlarm(alarm.id)}
									onCheckedChange={(enabled) => alarmClock.setAlarmEnabled(alarm.id, enabled)}
								/>
							);
						}}
					</For>
				</ul>
			</Show>
			<AlarmSheet />
		</main>
	);
}
