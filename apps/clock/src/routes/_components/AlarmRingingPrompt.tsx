import { Prompt } from "@sos/ui";
import { createMemo, Show } from "solid-js";
import { useAlarm } from "../../components/AlarmProvider";
import { useTimeFormat } from "../../components/TimeFormatProvider";
import { parseAlarmTime } from "../../utils/alarm";
import { formatClockTimeParts } from "../../utils/time";
import classes from "./AlarmRingingPrompt.module.scss";

export default function AlarmRingingPrompt() {
	const alarmClock = useAlarm();
	const timeFormat = useTimeFormat();
	// 保留最近触发的内容，避免退出过渡期间清空。
	const display = createMemo<ReturnType<typeof formatClockTimeParts> | undefined>((previous) => {
		const alarm = alarmClock.triggeredAlarm();
		if (!alarm) return previous;
		const { hour, minute } = parseAlarmTime(alarm.time);
		return formatClockTimeParts(hour, minute, timeFormat.hour12());
	});

	return (
		<Prompt.Root
			open={alarmClock.triggeredAlarm() !== undefined}
			withChrome
			headerProps={{ children: () => <Prompt.Title>闹钟</Prompt.Title> }}
			bodyProps={{ class: classes.content }}
			actions={[{ children: "关闭", props: { onClick: alarmClock.dismissAlarm } }]}
		>
			<Show when={display()}>
				{(value) => (
					<>
						<time class={classes.time}>{value().time}</time>
						<Show when={value().amPm}>
							<span class={classes.amPm}>{value().amPm}</span>
						</Show>
					</>
				)}
			</Show>
		</Prompt.Root>
	);
}
