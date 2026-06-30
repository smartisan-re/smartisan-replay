// Port of com.smartisanos.compass.util.DegreeUtil

const MAX_DEGREE = 180;
const MIN_DEGREE = -180;
const RANGE_DEGREE = 360;

/**
 * 计算从 `from` 旋转到 `to` 的最短带符号增量（-180..180）。
 * 用于跨 0/360（或 ±180）边界正确地求差值。
 */
export function getScanDiff(from: number, to: number): number {
	if (from * to >= 0) {
		return to - from;
	}
	const diff = to - from;
	if (to > 0) {
		return diff > MAX_DEGREE ? diff - RANGE_DEGREE : diff;
	}
	return -diff > MAX_DEGREE ? diff + RANGE_DEGREE : diff;
}

/**
 * 在 `from` 基础上加上带符号 `delta`，并 wrap 回 (-180, 180]。
 */
export function getTargetDegree(from: number, delta: number): number {
	const sum = from + delta;
	if (sum > MAX_DEGREE) return sum + MIN_DEGREE - MAX_DEGREE;
	if (sum < MIN_DEGREE) return sum + MAX_DEGREE - MIN_DEGREE;
	return sum;
}

/** 将任意角度归一到 [0, 360)。 */
export function translateToPositive(degree: number): number {
	return ((degree % RANGE_DEGREE) + RANGE_DEGREE) % RANGE_DEGREE;
}
