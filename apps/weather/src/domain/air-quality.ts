export function aqiLevel(aqi: number | null): string {
	if (aqi === null) return "暂无数据";
	if (aqi <= 50) return "优";
	if (aqi <= 100) return "良";
	if (aqi <= 150) return "轻度污染";
	if (aqi <= 200) return "中度污染";
	if (aqi <= 300) return "重度污染";
	return "严重污染";
}

export type Pollutant = "pm10" | "pm2_5" | "no2" | "o3" | "so2" | "co";

export type PollutantConcentrations = Readonly<Record<Pollutant, number | null>>;

const CHINA_AQI_BREAKPOINTS = [0, 50, 100, 150, 200, 300, 400, 500] as const;

/**
 * HJ 633—2026，表 3：实时报使用气态污染物 1 小时平均浓度限值；
 * PM10、PM2.5 的 1 小时平均浓度使用表中的日平均浓度限值。
 * @see https://www.mee.gov.cn/ywgz/fgbz/bz/bzwb/jcffbz/202602/W020260225366493492011.pdf
 */
const CHINA_REALTIME_AQI_CONCENTRATION_BREAKPOINTS: Readonly<Record<Pollutant, readonly number[]>> =
	{
		pm10: [0, 50, 120, 250, 350, 420, 500, 600],
		pm2_5: [0, 30, 60, 115, 150, 250, 350, 500],
		no2: [0, 100, 200, 700, 1200, 2340, 3090, 3840],
		o3: [0, 160, 200, 300, 400, 800, 1000, 1200],
		so2: [0, 150, 500, 650, 800],
		co: [0, 5, 10, 35, 60, 90, 120, 150],
	};

function roundHalfToEven(value: number, fractionDigits: number): number {
	const factor = 10 ** fractionDigits;
	const scaledValue = value * factor;
	const lowerInteger = Math.floor(scaledValue);
	const fraction = scaledValue - lowerInteger;
	if (fraction < 0.5 - Number.EPSILON) return lowerInteger / factor;
	if (fraction > 0.5 + Number.EPSILON) return (lowerInteger + 1) / factor;
	return (lowerInteger % 2 === 0 ? lowerInteger : lowerInteger + 1) / factor;
}

function pollutantConcentration(pollutant: Pollutant, value: number): number {
	return pollutant === "co" ? value / 1000 : value;
}

function chinaIndividualAqi(pollutant: Pollutant, value: number): number {
	const concentration = Math.max(0, pollutantConcentration(pollutant, value));
	const roundedConcentration =
		pollutant === "co" ? roundHalfToEven(concentration, 1) : roundHalfToEven(concentration, 0);
	const concentrationBreakpoints = CHINA_REALTIME_AQI_CONCENTRATION_BREAKPOINTS[pollutant];

	if (pollutant === "so2" && roundedConcentration > 800) return 200;
	for (let index = 1; index < concentrationBreakpoints.length; index += 1) {
		const highConcentration = concentrationBreakpoints[index]!;
		if (roundedConcentration > highConcentration) continue;
		const lowConcentration = concentrationBreakpoints[index - 1]!;
		const lowAqi = CHINA_AQI_BREAKPOINTS[index - 1]!;
		const highAqi = CHINA_AQI_BREAKPOINTS[index]!;
		return Math.ceil(
			((highAqi - lowAqi) / (highConcentration - lowConcentration)) *
				(roundedConcentration - lowConcentration) +
				lowAqi,
		);
	}

	return 500;
}

export function calculateChinaAqi(concentrations: PollutantConcentrations): number | null {
	const individualIndexes = (Object.entries(concentrations) as [Pollutant, number | null][])
		.filter((entry): entry is [Pollutant, number] => entry[1] !== null)
		.map(([pollutant, value]) => chinaIndividualAqi(pollutant, value));
	return individualIndexes.length === 0 ? null : Math.max(...individualIndexes);
}

const POLLUTANT_GRADES = [
	"excellent",
	"good",
	"light-pollution",
	"moderate-pollution",
	"heavy-pollution",
	"severe-pollution",
] as const;

export type PollutantGrade = (typeof POLLUTANT_GRADES)[number];

const POLLUTANT_GRADE_LABELS = [
	"优",
	"良",
	"轻度污染",
	"中度污染",
	"重度污染",
	"严重污染",
] as const;

function pollutantGradeIndex(pollutant: Pollutant, value: number): number {
	const individualAqi = chinaIndividualAqi(pollutant, value);
	const grade = CHINA_AQI_BREAKPOINTS.slice(1, -2).findIndex((limit) => individualAqi <= limit);
	return grade === -1 ? 5 : grade;
}

export function pollutantGrade(
	pollutant: Pollutant,
	value: number | null,
): PollutantGrade | undefined {
	return value === null ? undefined : POLLUTANT_GRADES[pollutantGradeIndex(pollutant, value)];
}

export function pollutantGradeLabel(pollutant: Pollutant, value: number | null): string {
	if (value === null) return "暂无数据";
	return POLLUTANT_GRADE_LABELS[pollutantGradeIndex(pollutant, value)]!;
}

export function pollutantValue(pollutant: Pollutant, value: number | null): string {
	if (value === null) return "--";
	return String(Math.round(pollutantConcentration(pollutant, value) * 10) / 10);
}
