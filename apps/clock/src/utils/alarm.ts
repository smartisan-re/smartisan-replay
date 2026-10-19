/** Parses the HH:mm value produced by the alarm editor. */
export function parseAlarmTime(time: string) {
	const [hour, minute] = time.split(":");
	return { hour: Number(hour), minute: Number(minute) };
}

/** The next local occurrence of a non-repeating alarm. */
export function getNextAlarmTime(time: string, now: number) {
	const { hour, minute } = parseAlarmTime(time);
	const next = new Date(now);
	next.setHours(hour, minute, 0, 0);
	if (next.getTime() <= now) next.setDate(next.getDate() + 1);
	return next.getTime();
}
