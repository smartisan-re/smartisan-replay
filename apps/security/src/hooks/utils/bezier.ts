/**
 * 复刻自 com.smartisanos.rotateview.a (BezierData.java)。
 * 原版用 De Casteljau 递归求一条任意阶 Bezier 曲线在参数 t 处的点；
 * 这里改成迭代版以减少分配，结果完全等价。
 */
export interface Point2D {
	x: number;
	y: number;
}

/**
 * 按 De Casteljau 在控制点列 controlPoints 上对参数 t∈[0,1] 求曲线点。
 * controlPoints 至少 1 个点；只有 1 个点时直接返回该点。
 */
export function bezierPoint(controlPoints: readonly Point2D[], t: number): Point2D {
	const count = controlPoints.length;
	if (count === 0) return { x: 0, y: 0 };
	if (count === 1) return { x: controlPoints[0]!.x, y: controlPoints[0]!.y };
	const workingX = Array.from<number>({ length: count });
	const workingY = Array.from<number>({ length: count });
	for (let i = 0; i < count; i += 1) {
		workingX[i] = controlPoints[i]!.x;
		workingY[i] = controlPoints[i]!.y;
	}
	for (let level = count - 1; level >= 1; level -= 1) {
		for (let i = 0; i < level; i += 1) {
			workingX[i] = (1 - t) * workingX[i]! + t * workingX[i + 1]!;
			workingY[i] = (1 - t) * workingY[i]! + t * workingY[i + 1]!;
		}
	}
	return { x: workingX[0]!, y: workingY[0]! };
}

/**
 * 复刻 d.a(int, int) / d.a(float, float)：返回 base ± random*magnitude。
 * 原版用 Random.nextInt(magnitude*2) - magnitude；JS 这里用 (Math.random()*2-1)*magnitude，
 * 数学等价（连续分布对应离散均匀，仅离散精度有微差）。
 */
export function randomAroundInt(base: number, magnitude: number): number {
	if (magnitude <= 0) return base;
	return Math.round(base + (Math.random() * 2 - 1) * magnitude);
}

export function randomAroundFloat(base: number, magnitude: number): number {
	if (magnitude <= 0) return base;
	return base + (Math.random() * 2 - 1) * magnitude;
}
