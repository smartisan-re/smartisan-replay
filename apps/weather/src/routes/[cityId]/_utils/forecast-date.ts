const WEEKDAY_LABELS = [
	"星期日",
	"星期一",
	"星期二",
	"星期三",
	"星期四",
	"星期五",
	"星期六",
] as const;

export function weekdayLabel(date: string): string {
	const year = Number(date.slice(0, 4));
	const month = Number(date.slice(5, 7));
	const day = Number(date.slice(8, 10));
	return WEEKDAY_LABELS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()]!;
}

export function forecastDateLabel(date: string): string {
	return `${date.slice(5, 7)}.${date.slice(8, 10)}\u00a0${weekdayLabel(date)}`;
}
