import { createMemo, For, Show } from "solid-js";
import classes from "./TimePicker.module.scss";
import WheelColumn from "./WheelColumn";

export interface TimePickerValue {
	hour: number;
	minute: number;
}

interface TimePickerProps {
	value: TimePickerValue;
	hour12: boolean;
	onValueChange: (value: TimePickerValue) => void;
}

const hours12 = Array.from({ length: 12 }, (_, index) => ({
	value: index + 1,
	label: (index + 1).toString(),
}));
const hours24 = Array.from({ length: 24 }, (_, hour) => ({
	value: hour,
	label: hour.toString().padStart(2, "0"),
}));
const minutes = Array.from({ length: 60 }, (_, minute) => ({
	value: minute,
	label: minute.toString().padStart(2, "0"),
}));
const periods = [
	{ value: 0, label: "AM" },
	{ value: 1, label: "PM" },
];

/** @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/view/SmartisanTimePicker.java */
export default function TimePicker(props: TimePickerProps) {
	const paintingBoxes = createMemo(() =>
		Array.from({
			length: Number(props.hour12 ? classes.paintingBoxCount3 : classes.paintingBoxCount2),
		}),
	);
	function changeHour(hour: number) {
		if (!props.hour12) {
			props.onValueChange({ ...props.value, hour });
			return;
		}

		const previousHour = props.value.hour % 12 || 12;
		let period = Math.floor(props.value.hour / 12);
		// 原版跨 11 ↔ 12 切换 AM/PM；滚动可能跳过中间项，按是否跨越边界判断。
		if ((previousHour === 12) !== (hour === 12)) period = 1 - period;
		props.onValueChange({ ...props.value, hour: (hour % 12) + period * 12 });
	}

	return (
		<div
			class={classes.root}
			data-hour12={props.hour12 ? "true" : "false"}
			role="group"
			aria-label="选择闹钟时间"
		>
			<div class={classes.background} aria-hidden="true">
				<For each={paintingBoxes()}>{() => <div />}</For>
			</div>
			<WheelColumn
				label="小时"
				options={props.hour12 ? hours12 : hours24}
				value={props.hour12 ? props.value.hour % 12 || 12 : props.value.hour}
				onValueChange={changeHour}
			/>
			<WheelColumn
				label="分钟"
				options={minutes}
				value={props.value.minute}
				onValueChange={(minute) => props.onValueChange({ ...props.value, minute })}
			/>
			<Show when={props.hour12}>
				<WheelColumn
					label="AM/PM"
					options={periods}
					value={Math.floor(props.value.hour / 12)}
					onValueChange={(period) =>
						props.onValueChange({ ...props.value, hour: (props.value.hour % 12) + period * 12 })
					}
				/>
			</Show>
		</div>
	);
}
