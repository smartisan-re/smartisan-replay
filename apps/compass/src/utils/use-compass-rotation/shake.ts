// Port of com.smartisanos.compass.hub.Shake
import { Degree } from "./degree";
import { getScanDiff, getTargetDegree } from "./degree-util";

const MAX_SIZE = 15;
const AVAILABLE_SIZE = 4;
const VARIANCE_LEN = 6;
const VARIANCE_THRESHOLD = 2;
const AVERAGE_LEN_RESET = 2;

/**
 * 自适应滑动平均：
 *  - 维护最近 15 个采样；
 *  - 若最近 6 个的标准差 < 2°，认为稳定，平均窗口逐帧增大；
 *  - 否则窗口 reset 到 2，迅速跟上变化。
 */
export class Shake {
	private samples: Degree[] = [];
	private averageLen = 1;
	private smoothedDegree = 0;

	isAvailable(): boolean {
		return this.samples.length >= AVAILABLE_SIZE;
	}

	degree(): number {
		return this.smoothedDegree;
	}

	receive(degree: Degree): void {
		this.samples.push(degree);
		while (this.samples.length > MAX_SIZE) {
			this.samples.shift();
		}
		if (!this.isAvailable()) return;

		if (this.computeVariance(VARIANCE_LEN) < VARIANCE_THRESHOLD) {
			this.averageLen =
				this.averageLen > this.samples.length ? this.samples.length : this.averageLen + 1;
		} else {
			this.averageLen = AVERAGE_LEN_RESET;
		}
		this.smoothedDegree = this.computeAverage(this.averageLen);
	}

	private computeAverage(windowLen: number): number {
		if (windowLen <= 0 || this.samples.length === 0) return 0;
		const size = this.samples.length;
		const start = size >= windowLen ? size - windowLen : 0;
		const baseDeg = this.samples[start]!.degree;
		let sumDiff = 0;
		for (let i = start; i < size; i++) {
			sumDiff += getScanDiff(baseDeg, this.samples[i]!.degree);
		}
		return getTargetDegree(baseDeg, sumDiff / (size - start));
	}

	private computeVariance(windowLen: number): number {
		const size = this.samples.length;
		if (windowLen <= 0 || size <= 1) return 0;
		const start = size >= windowLen ? size - windowLen : 0;
		const count = size - start;
		const baseDeg = this.samples[start]!.degree;
		const diffs: number[] = [];
		let sumDiff = 0;
		for (let i = start; i < size; i++) {
			const diff = getScanDiff(baseDeg, this.samples[i]!.degree);
			sumDiff += diff;
			diffs.push(diff);
		}
		const denom = count === 0 ? 1 : count;
		const mean = sumDiff / denom;
		let sqSum = 0;
		for (const value of diffs) {
			sqSum += (value - mean) * (value - mean);
		}
		const varDenom = denom !== 1 ? denom - 1 : 1;
		return Math.pow(sqSum / varDenom, 0.5);
	}
}
