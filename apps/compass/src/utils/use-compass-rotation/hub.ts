// Port of com.smartisanos.compass.hub.Hub
import { Degree } from "./degree";
import { translateToPositive } from "./degree-util";
import { Filter } from "./filter";
import { Predit } from "./predit";
import { Shake } from "./shake";

/** Filter → Shake → Predit 串接的角度处理中心。 */
export class Hub {
	private filter = new Filter();
	private shake = new Shake();
	private predit = new Predit();
	private targetDegree = 0;

	receive(raw: Degree): void {
		this.targetDegree = raw.targetDegree;
		this.filter.receive(raw);
		const filtered = this.filter.getResult();
		if (filtered === null) return;
		this.shake.receive(filtered);
	}

	/** 推进一帧物理仿真并返回展示用角度。 */
	degree(now: number = performance.now()): Degree {
		this.predit.rotationUpdate(translateToPositive(this.shake.degree()), true);
		const result = this.predit.degree(now);
		result.targetDegree = this.targetDegree;
		return result;
	}
}
