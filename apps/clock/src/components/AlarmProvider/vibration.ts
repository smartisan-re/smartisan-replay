export function startAlarmVibration() {
	if (!("vibrate" in navigator)) return () => {};

	const vibrate = () => navigator.vibrate(500);
	vibrate();
	const interval = setInterval(vibrate, 1_000);
	return () => {
		clearInterval(interval);
		navigator.vibrate(0);
	};
}
