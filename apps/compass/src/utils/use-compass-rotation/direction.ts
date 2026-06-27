// Port of CompassPresent.getDirection / accept
//
// 原 Java 中 `f==0` 分支判定写成 `f2<=22.5 && f2>337.5`（不可能为真，疑为 bug），
// 实际上「北」靠循环 fall-through 默认命中。这里保持完全一致的语义：
// 若没有任何方位命中，则默认返回「北」。

const DIRECTION_NAMES = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"] as const;

const DIRECTION_DEGREES = [0, 45, 90, 135, 180, 225, 270, 315];

export type DirectionName = (typeof DIRECTION_NAMES)[number];

function accept(centerDeg: number, probeDeg: number): boolean {
	if (centerDeg === 0) {
		// 原代码的 buggy 判定（保留以保证行为一致）
		return probeDeg <= 22.5 && probeDeg > 337.5;
	}
	return probeDeg <= centerDeg + 22.5 && probeDeg > centerDeg - 22.5;
}

export interface DirectionInfo {
	name: DirectionName;
	/** 0..359，对应展示给用户的设备朝向（与原代码 `359 - i` 一致）。 */
	angle: number;
}

/**
 * @param dialDegree Predit 输出的 CW 正旋转角（即 CSS 旋转角），整数。
 */
export function getDirection(dialDegree: number): DirectionInfo {
	const headingAngle = 359 - dialDegree;
	let matchedIndex = 0;
	for (let index = 0; index < DIRECTION_DEGREES.length; index++) {
		const centerDeg = DIRECTION_DEGREES[index]!;
		if (accept(centerDeg, headingAngle)) {
			matchedIndex = index;
			break;
		}
	}
	return { name: DIRECTION_NAMES[matchedIndex]!, angle: headingAngle };
}
