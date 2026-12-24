const twoDigits = (value: number) => value.toString().padStart(2, "0");

/** @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/ClockUtils.java — getFormattedDisplayByTime */
export function formatStopwatchTime(milliseconds: number) {
	const totalSeconds = Math.floor(milliseconds / 1000);
	const hours = Math.floor(totalSeconds / 3600);
	const minutes = Math.floor(totalSeconds / 60) % 60;
	const seconds = totalSeconds % 60;
	const time = `${twoDigits(minutes)}:${twoDigits(seconds)}`;
	if (hours > 0) return `${hours}:${time}`;
	return `${time}.${twoDigits(Math.floor(milliseconds / 10) % 100)}`;
}
