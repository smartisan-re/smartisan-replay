/**
 * 颜色插值工具，复刻原版 RotatePannel 中通过 ValueAnimator + ArgbEvaluator 在多色之间线性插值的行为。
 *
 * @source com/smartisanos/rotateview/b.java 的 ArgbEvaluator setter
 * @source RotatePannel.g() / h() 内 `this.k.a().setIntValues(...)` 指定的色板
 */

export type RgbTriple = readonly [red: number, green: number, blue: number];

/**
 * 把 #RRGGBB 字符串解析成 [r, g, b]。
 */
export function parseHexColor(hex: string): RgbTriple {
	const normalized = hex.startsWith("#") ? hex.slice(1) : hex;
	const red = Number.parseInt(normalized.slice(0, 2), 16);
	const green = Number.parseInt(normalized.slice(2, 4), 16);
	const blue = Number.parseInt(normalized.slice(4, 6), 16);
	return [red, green, blue];
}

/**
 * 把 [r, g, b] 转成 `rgb(r, g, b)` 字符串，用于 inline `style.backgroundColor`。
 */
export function formatRgb(color: RgbTriple): string {
	return `rgb(${color[0]}, ${color[1]}, ${color[2]})`;
}

/**
 * 在 N 个色站之间按 ratio (0..1) 线性插值，返回插值后的颜色。
 *
 * 原版的 ArgbEvaluator 是分段线性插值：把 [0..1] 均匀分成 (stops.length - 1) 段，
 * 每段在两个相邻色之间做线性插值。本函数行为与之保持一致。
 */
export function interpolatePalette(stops: readonly RgbTriple[], ratio: number): RgbTriple {
	if (stops.length === 0) return [0, 0, 0];
	if (stops.length === 1) return stops[0]!;
	// Math.min / Math.max 不会归一化 NaN——上游若传入 NaN 会一路传到 Math.floor 把 segmentIndex 也变成 NaN，
	// 进而 stops[NaN] = undefined，触发 "Cannot read properties of undefined (reading '0')"。
	// 这里先把非有限数兜底为 0，再做常规 clamp。
	const safeRatio = Number.isFinite(ratio) ? ratio : 0;
	const clampedRatio = Math.max(0, Math.min(1, safeRatio));
	const segmentCount = stops.length - 1;
	const scaled = clampedRatio * segmentCount;
	const segmentIndex = Math.min(segmentCount - 1, Math.floor(scaled));
	const localRatio = scaled - segmentIndex;
	const fromColor = stops[segmentIndex]!;
	const toColor = stops[segmentIndex + 1]!;
	return [
		Math.round(fromColor[0] + (toColor[0] - fromColor[0]) * localRatio),
		Math.round(fromColor[1] + (toColor[1] - fromColor[1]) * localRatio),
		Math.round(fromColor[2] + (toColor[2] - fromColor[2]) * localRatio),
	];
}

/**
 * 原版扫描色板：RotatePannel.g() 内
 *   `setIntValues(-8618880, -14322203, -18650, -355840, -2085587)`
 * 对应 #7c7c80 → #2575e5 → #ffb726 → #fa9200 → #e02d2d。
 */
export const SCANNING_COLOR_PALETTE: readonly RgbTriple[] = [
	parseHexColor("#7c7c80"),
	parseHexColor("#2575e5"),
	parseHexColor("#ffb726"),
	parseHexColor("#fa9200"),
	parseHexColor("#e02d2d"),
];

/**
 * 原版清理色板：RotatePannel.h() 内
 *   `setIntValues(-2085587, -355840, -18650, -14322203)`
 * 对应 #e02d2d → #fa9200 → #ffb726 → #2575e5（红回到蓝）。
 */
export const CLEANING_COLOR_PALETTE: readonly RgbTriple[] = [
	parseHexColor("#e02d2d"),
	parseHexColor("#fa9200"),
	parseHexColor("#ffb726"),
	parseHexColor("#2575e5"),
];
