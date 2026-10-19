/**
 * @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/fragment/WorldClockFragment.java — local date
 * @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/view/SmallWorldClockViewGroup.java — relative day and time
 * @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/java/com/smartisanos/clock/ClockUtils.java — getTimeZoneHintString
 */
import { formatClockTimeParts } from "../../../utils/time";

type DateTimePart = "year" | "month" | "day" | "hour" | "minute" | "second";

export function formatLocalDate(now: number) {
	const date = new Date(now);
	const month = (date.getMonth() + 1).toString().padStart(2, "0");
	const day = date.getDate().toString().padStart(2, "0");
	const weekday = new Intl.DateTimeFormat("zh-CN", { weekday: "long" }).format(now);
	return `${month}.${day} ${weekday}`;
}

function formatRelativeTime(difference: number) {
	if (difference === 0) return "和本地时间一样";
	const hours = Math.floor(Math.abs(difference) / 60);
	const minutes = Math.abs(difference) % 60;
	const direction = difference > 0 ? "快" : "慢";
	return `${direction}${hours > 0 ? ` ${hours} 小时` : ""}${minutes > 0 ? ` ${minutes} 分钟` : ""}`;
}

export function createCityTimeFormatter(timeZone: string) {
	const dateTimeFormatter = new Intl.DateTimeFormat("en", {
		calendar: "gregory",
		numberingSystem: "latn",
		year: "numeric",
		month: "numeric",
		day: "numeric",
		hour: "numeric",
		minute: "numeric",
		second: "numeric",
		hourCycle: "h23",
		timeZone,
	});

	return (now: number, hour12: boolean) => {
		const parts = Object.fromEntries(
			dateTimeFormatter.formatToParts(now).map(({ type, value }) => [type, value]),
		) as Record<DateTimePart, string>;
		const hour = Number(parts.hour);
		const minute = Number(parts.minute);
		const second = Number(parts.second);
		// 简化昼夜判定：当地 06:00–18:00 为白天。
		const variant: "light" | "dark" = hour >= 18 || hour < 6 ? "dark" : "light";
		const local = new Date(now);
		const cityDay = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day));
		const localDay = Date.UTC(local.getFullYear(), local.getMonth(), local.getDate());
		// 日历日期按 UTC 编码，仅用于比较墙上时间，不将它当作实际时间戳。
		const difference =
			(cityDay - localDay) / 60_000 +
			hour * 60 +
			minute -
			local.getHours() * 60 -
			local.getMinutes();

		return {
			...formatClockTimeParts(hour, minute, hour12),
			variant,
			handAngles: {
				hour: ((hour % 12) + minute / 60) * 30,
				minute: (minute + second / 60) * 6,
				second: second * 6,
			},
			day:
				difference === 0
					? undefined
					: cityDay === localDay
						? "今天"
						: cityDay > localDay
							? "明天"
							: "昨天",
			relativeTime: formatRelativeTime(difference),
		};
	};
}
