const twoDigits = (value: number) => value.toString().padStart(2, "0");

/** @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/fragment/TimerFragment.java — updateUiByTimeWithRulerView */
export function formatTimerTime(milliseconds: number) {
	const totalSeconds = Math.ceil(milliseconds / 1000);
	const minutes = Math.floor(totalSeconds / 60);
	const seconds = totalSeconds % 60;
	return `${twoDigits(minutes)}:${twoDigits(seconds)}`;
}
