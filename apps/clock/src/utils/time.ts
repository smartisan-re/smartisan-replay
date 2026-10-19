const twoDigits = (value: number) => value.toString().padStart(2, "0");

/** @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/view/SmallAlarmClockViewGroup.java — 12/24-hour display */
export function formatClockTimeParts(hour: number, minute: number, hour12: boolean) {
	const amPm: "AM" | "PM" | undefined = hour12 ? (hour >= 12 ? "PM" : "AM") : undefined;
	return {
		time: `${twoDigits(hour12 ? hour % 12 || 12 : hour)}:${twoDigits(minute)}`,
		amPm,
	};
}
