import type { Ringtone } from "@sos/media";
import {
	createContext,
	createEffect,
	createMemo,
	createSignal,
	on,
	onCleanup,
	useContext,
	type Accessor,
	type JSX,
} from "solid-js";
import { createStore } from "solid-js/store";
import { getNextAlarmTime } from "../../utils/alarm";
import { playRingtone, prepareRingtone } from "../../utils/ringtone";
import { useClockNow } from "../ClockRuntimeProvider";
import { startAlarmVibration } from "./vibration";

const AUTO_SILENCE_DELAY = 20 * 60_000;
const MAX_ALARM_LATENESS = 30 * 60_000;

export interface AlarmSettings {
	time: string;
	ringtone: Ringtone;
}

export interface AlarmRecord extends AlarmSettings {
	id: string;
	enabled: boolean;
	triggerAt: number;
}

interface AlarmContextValue {
	now: Accessor<number>;
	alarms: Accessor<AlarmRecord[]>;
	triggeredAlarm: Accessor<AlarmRecord | undefined>;
	nextAlarm: Accessor<AlarmRecord | undefined>;
	addAlarm: (settings: AlarmSettings) => void;
	updateAlarm: (id: string, settings: AlarmSettings) => void;
	removeAlarm: (id: string) => void;
	setAlarmEnabled: (id: string, enabled: boolean) => void;
	dismissAlarm: () => void;
}

const AlarmContext = createContext<AlarmContextValue>();

interface AlarmProviderProps {
	children?: JSX.Element;
}

export function AlarmProvider(props: AlarmProviderProps) {
	const now = useClockNow();
	const [alarms, setAlarms] = createStore<AlarmRecord[]>([]);
	// 原版列表按小时、分钟排序；下一次响铃仍按 triggerAt 单独计算。
	const sortedAlarms = createMemo(() =>
		[...alarms].sort((left, right) => left.time.localeCompare(right.time)),
	);
	const [triggeredAlarm, setTriggeredAlarm] = createSignal<AlarmRecord>();
	const nextAlarm = createMemo(
		() =>
			alarms
				.filter((alarm) => alarm.enabled)
				.sort((left, right) => left.triggerAt - right.triggerAt)[0],
	);

	function addAlarm(settings: AlarmSettings) {
		prepareRingtone(settings.ringtone.url);
		const now = Date.now();
		const alarm: AlarmRecord = {
			id: globalThis.crypto?.randomUUID?.() ?? `${now}-${Math.random()}`,
			...settings,
			enabled: true,
			triggerAt: getNextAlarmTime(settings.time, now),
		};

		setAlarms((current) => [...current, alarm]);
	}

	function updateAlarm(id: string, settings: AlarmSettings) {
		prepareRingtone(settings.ringtone.url);
		const triggerAt = getNextAlarmTime(settings.time, Date.now());
		// 与原版编辑保存一致：重新启用，并安排下一次响铃。
		setAlarms((alarm) => alarm.id === id, { ...settings, enabled: true, triggerAt });
	}

	function removeAlarm(id: string) {
		setAlarms((current) => current.filter((alarm) => alarm.id !== id));
	}

	function setAlarmEnabled(id: string, enabled: boolean) {
		setAlarms(
			(alarm) => alarm.id === id,
			(alarm) => {
				if (enabled) prepareRingtone(alarm.ringtone.url);
				return {
					enabled,
					triggerAt: enabled ? getNextAlarmTime(alarm.time, Date.now()) : alarm.triggerAt,
				};
			},
		);
	}

	function handleDueAlarm(alarm: AlarmRecord, currentTime: number) {
		const triggered = { ...alarm, enabled: false };
		setAlarms((candidate) => candidate.id === alarm.id, "enabled", false);
		// 不重复的闹钟到期即停用，超过 30 分钟不再补响。
		if (currentTime - alarm.triggerAt <= MAX_ALARM_LATENESS) {
			setTriggeredAlarm(triggered);
		}
	}

	function dismissAlarm() {
		setTriggeredAlarm(undefined);
	}

	createEffect(
		on(triggeredAlarm, (alarm) => {
			if (!alarm) return;
			const stopRingtone = playRingtone(alarm.ringtone.url, { loop: true });
			const stopVibration = startAlarmVibration();
			const stop = () => {
				stopRingtone();
				stopVibration();
			};
			// 自动停声、停振不关闭提醒，仍等待用户确认。
			const timeout = setTimeout(stop, AUTO_SILENCE_DELAY);
			onCleanup(() => {
				clearTimeout(timeout);
				stop();
			});
		}),
	);

	createEffect(() => {
		const currentTime = now();
		for (const alarm of alarms) {
			if (alarm.enabled && alarm.triggerAt <= currentTime) {
				handleDueAlarm(alarm, currentTime);
			}
		}
	});

	return (
		<AlarmContext.Provider
			value={{
				now,
				alarms: sortedAlarms,
				triggeredAlarm,
				nextAlarm,
				addAlarm,
				updateAlarm,
				removeAlarm,
				setAlarmEnabled,
				dismissAlarm,
			}}
		>
			{props.children}
		</AlarmContext.Provider>
	);
}

export function useAlarm() {
	const alarm = useContext(AlarmContext);
	if (!alarm) throw new Error("useAlarm must be used inside AlarmProvider");
	return alarm;
}
