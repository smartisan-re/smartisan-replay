import { useLocation, useNavigate, useSearchParams } from "@sos/app-clock/router.api.ts";
import { alarms, defaultAlarmId, type Ringtone } from "@sos/media";
import { Sheet } from "@sos/ui";
import { createEffect, createSignal, on, Show } from "solid-js";
import { useAlarm } from "../../../../components/AlarmProvider";
import { useTimeFormat } from "../../../../components/TimeFormatProvider";
import { parseAlarmTime } from "../../../../utils/alarm";
import AlarmForm from "./AlarmForm";
import classes from "./AlarmSheet.module.scss";
import RingtonePicker from "./RingtonePicker";
import type { TimePickerValue } from "./TimePicker";

const defaultRingtone = alarms.find((ringtone) => ringtone.id === defaultAlarmId)!;

function defaultTime() {
	const value = new Date();
	return { hour: value.getHours(), minute: value.getMinutes() };
}

export default function AlarmSheet() {
	const alarmClock = useAlarm();
	const timeFormat = useTimeFormat();
	const navigate = useNavigate();
	const location = useLocation("/alarm");
	const [searchParams] = useSearchParams("/alarm");
	const [open, setOpen] = createSignal(false);
	const [ringtoneOpen, setRingtoneOpen] = createSignal(false);
	const [time, setTime] = createSignal<TimePickerValue>(defaultTime());
	const [ringtone, setRingtone] = createSignal<Ringtone>(defaultRingtone);
	const [editingAlarmId, setEditingAlarmId] = createSignal<string>();
	let ringtoneButton!: HTMLElement;
	const routeOpen = () =>
		searchParams.addAlarm !== undefined || searchParams.editAlarm !== undefined;
	const title = () => (editingAlarmId() === undefined ? "新建闹钟" : "编辑闹钟");

	createEffect(
		on([() => searchParams.addAlarm, () => searchParams.editAlarm], ([add, editId]) => {
			if (editId !== undefined) {
				const alarm = alarmClock.alarms().find((alarm) => alarm.id === editId);
				// 路由可能来自历史记录，目标闹钟可能已经删除。
				if (!alarm) {
					setOpen(false);
					navigate({ to: "/alarm" }, { replace: true, state: {} });
					return;
				}
				setEditingAlarmId(editId);
				setTime(parseAlarmTime(alarm.time));
				setRingtone(alarm.ringtone);
			} else if (add !== undefined) {
				setEditingAlarmId(undefined);
				setTime(defaultTime());
				setRingtone(defaultRingtone);
			}
			setOpen(add !== undefined || editId !== undefined);
		}),
	);
	createEffect(
		on(ringtoneOpen, (next, previous) => {
			if (!next && previous && open()) ringtoneButton.focus({ preventScroll: true });
		}),
	);

	function saveAlarm(time: string) {
		const id = editingAlarmId();
		const settings = { time, ringtone: ringtone() };
		if (id === undefined) alarmClock.addAlarm(settings);
		else alarmClock.updateAlarm(id, settings);
		setOpen(false);
	}

	function finishOpenChange(next: boolean) {
		if (next) return;
		setRingtoneOpen(false);
		if (!routeOpen()) return;
		if (location.state?.alarmSheetHistoryEntry) navigate(-1);
		else navigate({ to: "/alarm" }, { replace: true, state: {} });
	}

	return (
		<Sheet.Root
			open={open()}
			onOpenChange={setOpen}
			onOpenChangeComplete={finishOpenChange}
			viewportProps={{ class: classes.viewport }}
			popupProps={{
				"aria-label": ringtoneOpen() ? "铃声" : title(),
				class: classes.popup,
			}}
		>
			<Sheet.Content class={classes.dialogFrame}>
				<AlarmForm
					title={title()}
					value={time()}
					ringtoneName={ringtone().name}
					onValueChange={setTime}
					hidden={ringtoneOpen()}
					now={alarmClock.now()}
					hour12={timeFormat.hour12()}
					onSubmit={saveAlarm}
					onCancel={() => setOpen(false)}
					onRingtone={() => setRingtoneOpen(true)}
					ringtoneRef={(element) => (ringtoneButton = element)}
				/>
				<Show when={ringtoneOpen()}>
					<RingtonePicker
						open={open()}
						value={ringtone()}
						onValueChange={setRingtone}
						onBack={() => setRingtoneOpen(false)}
					/>
				</Show>
			</Sheet.Content>
		</Sheet.Root>
	);
}
