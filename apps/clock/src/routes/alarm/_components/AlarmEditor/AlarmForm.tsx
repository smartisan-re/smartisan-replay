import { ListContentItem, TitleBar } from "@sos/ui";
import { createMemo } from "solid-js";
import { getNextAlarmTime } from "../../../../utils/alarm";
import { formatAlarmRemainingTime } from "../../_utils/time";
import classes from "./AlarmForm.module.scss";
import TimePicker, { type TimePickerValue } from "./TimePicker";

interface AlarmFormProps {
	title: string;
	value: TimePickerValue;
	ringtoneName: string;
	onValueChange: (value: TimePickerValue) => void;
	hidden: boolean;
	now: number;
	hour12: boolean;
	onSubmit: (time: string) => void;
	onCancel: () => void;
	onRingtone: () => void;
	ringtoneRef: (element: HTMLElement) => void;
}

export default function AlarmForm(props: AlarmFormProps) {
	const alarmTime = createMemo(() => {
		const value = props.value;
		return `${value.hour.toString().padStart(2, "0")}:${value.minute.toString().padStart(2, "0")}`;
	});
	const remaining = createMemo(() => {
		const now = props.now;
		return formatAlarmRemainingTime(getNextAlarmTime(alarmTime(), now) - now);
	});

	const submit = (event: SubmitEvent) => {
		event.preventDefault();
		props.onSubmit(alarmTime());
	};

	return (
		<form class={classes.root} hidden={props.hidden} onSubmit={submit}>
			<TitleBar
				title={props.title}
				startSection={
					<button type="button" class={classes.cancel} aria-label="取消" onClick={props.onCancel} />
				}
				endSection={<button type="submit" class={classes.save} aria-label="保存" />}
			/>
			<div class={classes.content}>
				<p class={classes.remaining}>{remaining()}</p>
				<div class={classes.picker}>
					<TimePicker
						value={props.value}
						hour12={props.hour12}
						onValueChange={props.onValueChange}
					/>
				</div>
				{/* 重复和标签仍只保留外观。 */}
				<div class={classes.settings}>
					<ListContentItem
						defaultContent={{ title: "重复" }}
						defaultEndSection={{ subtitle: "不重复" }}
					/>
					<ListContentItem
						render="button"
						type="button"
						class={classes.ringtone}
						ref={props.ringtoneRef}
						onClick={props.onRingtone}
						defaultContent={{ title: "铃声" }}
						defaultEndSection={{ subtitle: props.ringtoneName }}
					/>
					<ListContentItem
						defaultContent={{ title: "标签" }}
						defaultEndSection={{ subtitle: "闹钟" }}
					/>
				</div>
			</div>
		</form>
	);
}
