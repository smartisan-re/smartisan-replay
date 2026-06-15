// Port of com.smartisanos.compass.hub.Predit
import { Degree } from "./degree";

const INERTIA_MOMENT_DEFAULT = 0.01;
const ALPHA_DEFAULT = 0.6;
const SPRING_CONSTANT_DEFAULT = 300;
const ANGLE_DELTA_THRESHOLD = 0.2;
const TIME_DELTA_THRESHOLD_SEC = 0.25;
const STABLE_DETECT_THRESHOLD = 0.1;

/**
 * Verlet 风格阻尼弹簧：每帧把 currentAngle 向 newAngle 推进。
 *   torque = B · sin(new - cur)（cross-product 形式，跨边界稳定）
 *   next = ((2·cur − pre)·a + b·cur + torque) / (a + b)
 *   a = I / dt1 / dt2,  b = α / dt1
 */
export class Predit {
	private inertiaMoment = INERTIA_MOMENT_DEFAULT;
	private alpha = ALPHA_DEFAULT;
	private springConstant = SPRING_CONSTANT_DEFAULT;

	private angleCur = 0;
	private anglePre = 0;
	private angleNew = 0;
	private angleLastDrawn = 0;
	private lastAngle = 0;
	private timeCur = 0;
	private timePre = 0;
	private hasTimeBase = false;

	private animationOn = false;
	private stableDegree = Number.MAX_VALUE;

	setPhysical(inertia: number, alpha: number, springConstant: number): void {
		this.inertiaMoment = inertia < 0 ? INERTIA_MOMENT_DEFAULT : inertia;
		this.alpha = alpha < 0 ? ALPHA_DEFAULT : alpha;
		this.springConstant = springConstant < 0 ? SPRING_CONSTANT_DEFAULT : springConstant;
	}

	/**
	 * 更新目标角；animated=false 时瞬时落位，true 时启用动画。
	 */
	rotationUpdate(target: number, animated: boolean): void {
		if (animated) {
			if (Math.abs(this.angleNew - target) > ANGLE_DELTA_THRESHOLD) {
				this.angleNew = target;
			}
			const stableProbe = Math.abs(target + this.currentDegree() - 360);
			if (
				this.stableDegree === Number.MAX_VALUE &&
				stableProbe < STABLE_DETECT_THRESHOLD &&
				stableProbe !== 0
			) {
				this.stableDegree = this.currentDegree();
			}
			this.animationOn = true;
			return;
		}
		this.angleCur = target;
		this.anglePre = target;
		this.angleNew = target;
		this.angleLastDrawn = target;
		this.animationOn = false;
	}

	/** 推进一帧并返回当前角度（CW 正，0..360）。 */
	degree(now: number = performance.now()): Degree {
		if (!this.animationOn || this.angleRecalculate(now)) {
			this.lastAngle = this.angleCur;
		}
		const result = new Degree(this.currentDegree(), now);
		result.stableDegree = this.stableDegree;
		return result;
	}

	private angleRecalculate(now: number): boolean {
		// 原 Android 用 elapsedRealtime()（自开机以来的毫秒），首次调用必定 > 250ms，
		// 走 clamp 分支自然初始化 timeCur/timePre。
		// 浏览器 performance.now() 是页面 time origin 后的相对时间，挂载快时 now < 250ms，
		// dt2 会恒等于 0、反复 return false，前 ~250ms 动画卡死。
		// 这里在首次调用显式初始化时间基准，等效原版 clamp 后的 dt1 = dt2 = 0.25。
		if (!this.hasTimeBase) {
			this.timePre = now - 2 * TIME_DELTA_THRESHOLD_SEC * 1000;
			this.timeCur = now - TIME_DELTA_THRESHOLD_SEC * 1000;
			this.hasTimeBase = true;
		}
		let dt1 = (now - this.timeCur) / 1000;
		if (dt1 === 0) return false;
		if (dt1 > TIME_DELTA_THRESHOLD_SEC) {
			this.timeCur = Math.round(250) + now;
			dt1 = TIME_DELTA_THRESHOLD_SEC;
		}
		let dt2 = (this.timeCur - this.timePre) / 1000;
		if (dt2 === 0) return false;
		if (dt2 > TIME_DELTA_THRESHOLD_SEC) dt2 = TIME_DELTA_THRESHOLD_SEC;

		const a = this.inertiaMoment / dt1 / dt2;
		const b = this.alpha / dt1;
		const newRad = (this.angleNew * Math.PI) / 180;
		const curRad = (this.angleCur * Math.PI) / 180;
		const torque =
			this.springConstant *
			(Math.sin(newRad) * Math.cos(curRad) - Math.sin(curRad) * Math.cos(newRad));

		const next = ((2 * this.angleCur - this.anglePre) * a + b * this.angleCur + torque) / (a + b);

		this.anglePre = this.angleCur;
		this.angleCur = next;
		this.timePre = this.timeCur;
		this.timeCur = now;

		if (Math.abs(this.angleLastDrawn - this.angleCur) < ANGLE_DELTA_THRESHOLD) {
			return false;
		}
		this.angleLastDrawn = this.angleCur;
		return true;
	}

	/** CSS/Canvas CW 正方向旋转角度，归一到 [0, 360)。 */
	currentDegree(): number {
		let value = -this.lastAngle % 360;
		if (value < 0) value += 360;
		return value % 360;
	}
}
