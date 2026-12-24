const WEATHER_LABELS: Readonly<Record<number, string>> = {
	0: "晴",
	1: "多云",
	2: "多云",
	3: "阴",
	45: "雾",
	48: "雾凇",
	51: "小毛毛雨",
	53: "中等毛毛雨",
	55: "浓毛毛雨",
	56: "轻度冻毛毛雨",
	57: "浓冻毛毛雨",
	61: "小雨",
	63: "中雨",
	65: "大雨",
	66: "轻度冻雨",
	67: "强冻雨",
	71: "小雪",
	73: "中雪",
	75: "大雪",
	77: "米雪",
	80: "小阵雨",
	81: "阵雨",
	82: "强阵雨",
	85: "小阵雪",
	86: "强阵雪",
	95: "雷阵雨",
	96: "雷阵雨伴小冰雹",
	99: "雷阵雨伴强冰雹",
};

export function weatherLabel(code: number): string {
	return WEATHER_LABELS[code] ?? "未知天气";
}

export type WeatherTheme = "000" | "00" | "01" | "02" | "03" | "04" | "05" | "06" | "07";

export function weatherTheme(code: number | undefined): WeatherTheme {
	if (code === 0) return "00";
	if (code === 1 || code === 2) return "01";
	if (code === 3) return "02";
	if (code === 45 || code === 48) return "05";
	if (code === 71 || code === 73 || code === 75 || code === 77 || code === 85 || code === 86) {
		return "04";
	}
	if (
		code === 51 ||
		code === 53 ||
		code === 55 ||
		code === 56 ||
		code === 57 ||
		code === 61 ||
		code === 63 ||
		code === 65 ||
		code === 66 ||
		code === 67 ||
		code === 80 ||
		code === 81 ||
		code === 82 ||
		code === 95 ||
		code === 96 ||
		code === 99
	) {
		return "03";
	}
	return "000";
}

export function weatherCondition(code: number): string {
	if (code === 0) return "clear";
	if (code === 1 || code === 2) return "partly-cloudy";
	if (code === 3) return "overcast";
	if (code === 45 || code === 48) return "fog";
	if (code === 51) return "light-drizzle";
	if (code === 53) return "moderate-drizzle";
	if (code === 55) return "heavy-drizzle";
	if (code === 56 || code === 57) return "freezing-drizzle";
	if (code === 61) return "light-rain";
	if (code === 63) return "moderate-rain";
	if (code === 65) return "heavy-rain";
	if (code === 66 || code === 67) return "freezing-rain";
	if (code === 80 || code === 81 || code === 82) return "rain-showers";
	if (code === 71) return "light-snow";
	if (code === 73) return "moderate-snow";
	if (code === 75) return "heavy-snow";
	if (code === 77) return "snow-grains";
	if (code === 85 || code === 86) return "snow-showers";
	if (code === 95) return "thunderstorm";
	if (code === 96 || code === 99) return "thunderstorm-hail";
	return "unknown";
}
