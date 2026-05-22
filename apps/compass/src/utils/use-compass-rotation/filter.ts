// Port of com.smartisanos.compass.hub.Filter
import { Degree } from "./degree";
import { getScanDiff, getTargetDegree } from "./degree-util";

const BUFFER_LEN = 3;
const MAX_SPEED_DEG_PER_SEC = 300;
const REVERSAL_THRESHOLD_DEG = 1;

/**
 * 3 个采样的滑动缓冲：
 *  - 若中间样本相对前后两侧呈方向反转 (>1°)，视为毛刺，用首尾平均替换；
 *  - 同时把两两间的角速度 clamp 在 300°/s。
 */
export class Filter {
	private cacheDegrees: Degree[] = [];
	private result: Degree | null = null;

	receive(degree: Degree): void {
		this.cacheDegrees.push(degree);
		this.runFilter();
	}

	getResult(): Degree | null {
		return this.result ? this.result.copy() : null;
	}

	private runFilter(): void {
		while (this.cacheDegrees.length > BUFFER_LEN) {
			this.cacheDegrees.shift();
		}
		if (this.cacheDegrees.length !== BUFFER_LEN) return;

		const first = this.cacheDegrees[0]!;
		const middle = this.cacheDegrees[1]!;
		const last = this.cacheDegrees[2]!;

		const diffFirstMid = getScanDiff(first.degree, middle.degree);
		const diffMidLast = getScanDiff(middle.degree, last.degree);

		// 反向毛刺：左右两段方向相反且都超过 1°
		if (
			diffMidLast * diffFirstMid < 0 &&
			Math.abs(diffMidLast) > REVERSAL_THRESHOLD_DEG &&
			Math.abs(diffFirstMid) > REVERSAL_THRESHOLD_DEG
		) {
			middle.degree = getTargetDegree(first.degree, getScanDiff(first.degree, last.degree) / 2);
		}

		this.clampMaxSpeed(first, middle);
		this.result = middle;
	}

	private clampMaxSpeed(from: Degree, to: Degree): void {
		const fromDeg = from.degree;
		const toDeg = to.degree;
		const maxStepDeg = (Math.abs(to.time - from.time) * MAX_SPEED_DEG_PER_SEC) / 1000;
		const diff = getScanDiff(fromDeg, toDeg);
		if (Math.abs(diff) > maxStepDeg) {
			const signedStep = diff <= 0 ? -maxStepDeg : maxStepDeg;
			to.degree = getTargetDegree(fromDeg, signedStep);
		}
	}
}
