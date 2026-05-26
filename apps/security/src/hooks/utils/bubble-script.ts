import { bezierPoint, randomAroundFloat, randomAroundInt, type Point2D } from "./bezier";

/**
 * 复刻 com.smartisanos.rotateview.BezierBubbleView + Bubble。
 * 原版用 ObjectAnimator 给 50 个 Bubble 实例驱动 "location" / "alpha" 属性；
 * 这里把每个气泡折成纯数据 BubbleSpec，再用单条 rAF 时间线在 BezierLayer 渲染。
 */
export type BubbleStage = "TRASH" | "MEMORY" | "STORAGE";

/** 一个气泡的不变规格——出生时随机化一次，之后只随时间演化坐标/alpha。 */
export interface BubbleSpec {
	/** 复刻 setControlPoints(aVar, f)：原首点不动，其余点按 f/i 幅度 jitter。 */
	controlPoints: Point2D[];
	/** ObjectAnimator.setStartDelay(d.a.nextInt(h))；h=400ms。 */
	startDelayMs: number;
	/** d.a(f, g)；f=2000ms, g=400ms。 */
	durationMs: number;
	/**
	 * ObjectAnimator.ofFloat(b, "location", 0, d.a(1-j, j))；j=1/3。
	 * d.a(base, magnitude) = base + (random*2-1)*magnitude，所以 d.a(2/3, 1/3) 的实际值域是 [1/3, 1]——
	 * 多数气泡能跑完到接近终点（panelCenter），少数停在 1/3 附近，形成“密集喷到中心、稀疏散在半路”的层次。
	 */
	locationEnd: number;
	/** d.a(b, c)；b=5, c=2 ⇒ 半径 ∈ [3, 7]。 */
	radius: number;
	/** d.a(d, e)；d=155, e=100 ⇒ 初始 alpha ∈ [55, 255]。 */
	baseAlpha: number;
	/** stage 颜色，CSS rgb 字符串。 */
	color: string;
	/** 所属 stage 的播放窗口（毫秒），供 stageMaxDurationMs() 使用。 */
	stageWindowMs: number;
}

export interface BuildStageOptions {
	/** 起点（Bezier controlPoints[0]）：对应 ControllPositionData 列表首项，即按钮的红点。 */
	redDot: Point2D;
	/** 终点（Bezier controlPoints[last]）：对应列表末项，即面板中心——气泡被吸入此处。 */
	panelCenter: Point2D;
	/** 此 stage 用的颜色（rgb 字符串）。 */
	color: string;
	/**
	 * 控制点 jitter 总幅度，原版 i=300dp（BezierBubbleView.i）。
	 * f/index 递减：index=1 抖 ±jitterMagnitude，index=2 抖 ±jitterMagnitude/2，依此类推。
	 */
	jitterMagnitude?: number;
	/** 气泡数量，原版 a=50。 */
	count?: number;
	/** 主时长基准，原版 f=2000ms。 */
	durationBaseMs?: number;
	/** 主时长抖动，原版 g=400ms。 */
	durationJitterMs?: number;
	/** 起播延迟最大值，原版 h=400ms（jadx 写的 DEFAULT_DRAG_ANIMATION_DURATION 默认 400）。 */
	startDelayMaxMs?: number;
	/** 半径基准与抖动，原版 b=5,c=2。 */
	radiusBase?: number;
	radiusJitter?: number;
	/** alpha 基准与抖动，原版 d=155,e=100。 */
	alphaBase?: number;
	alphaJitter?: number;
	/** location 终点比例：原版 d.a(1-j, j)，j=1/3 ⇒ 终点 ∈ [1/3, 1]，但实际取 [0, 2/3]。
	    这里我们直接给一个 base + jitter，base=2/3, jitter=1/3。 */
	locationEndBase?: number;
	locationEndJitter?: number;
	/**
	 * 整组 stage 的播放窗口（毫秒）。
	 * 设置后会把每个 bubble 的 (startDelay + duration) 硬性夹到 ≤ stageWindowMs - stageTailMs，
	 * 保证窗口结束前所有 bubble 都已完成各自的运动，再切下一个 stage 不会出现
	 * "半截 bubble 被剪掉"的视觉跳变。stageMaxDurationMs() 会返回这个值。
	 */
	stageWindowMs?: number;
	/** stage 窗口末尾保留的静默时段（毫秒）；默认 100ms。 */
	stageTailMs?: number;
}

const DEFAULT_OPTIONS: Required<Omit<BuildStageOptions, "redDot" | "panelCenter" | "color">> = {
	jitterMagnitude: 300,
	count: 50,
	durationBaseMs: 2000,
	durationJitterMs: 400,
	startDelayMaxMs: 400,
	radiusBase: 5,
	radiusJitter: 2,
	alphaBase: 155,
	alphaJitter: 100,
	locationEndBase: 2 / 3,
	locationEndJitter: 1 / 3,
	// 默认窗口 = 最大可能总时长（duration_max + startDelay_max），
	// 即 2000+400+400 = 2800ms；调用方可显式覆盖。
	stageWindowMs: 2800,
	stageTailMs: 100,
};

/**
 * 在 redDot (起点) 与"风扇下方进气口" (终点) 之间合成基础控制点列。
 *
 * 设计要点：
 *   - 原版风扇贴图正中是实心扇叶轴心，真正"吸气"的区域在边缘。所以终点
 *     从 panelCenter **下移** intakeRadiusRatio*startRadius 到风扇下沿，
 *     让粒子看起来是从下方被吸进去，而不是穿到正中点凭空消失。
 *   - sweep 路径固定走 视觉 CCW：右侧 → 顶部 → 左侧 → 下方进气口。
 *     通过把中间控制点摆在 (右/上/左/左下) 四个固定方向（屏幕坐标系，y 向下）
 *     来逼出这条环绕轨迹。三个按钮都在面板下方、redDot 的初始角度都接近 +90°，
 *     所以"起点 → 右 → 上 → 左 → 下"的视觉顺序对所有 stage 都成立。
 *
 * 原版 ControllPositionData 是从 XML string-array 读真实控制点；dex 里已被剥离，
 * 这里靠几何合成接近的曲线。
 */
function synthesizeControlPath(redDot: Point2D, panelCenter: Point2D): Point2D[] {
	const deltaX = redDot.x - panelCenter.x;
	const deltaY = redDot.y - panelCenter.y;
	const startRadius = Math.hypot(deltaX, deltaY) || 1;
	// ----------------------------------------------------------------------------
	// 可调参数：环绕路径形状
	// ----------------------------------------------------------------------------
	// 每个 stop 以极坐标 (radiusRatio * startRadius, angleDeg) 描述，
	// 极点 = panelCenter，角度沿"屏幕 y 朝下"的数学约定：
	//
	//   屏幕方向       angleDeg
	//   ─────────     ─────────
	//   右 (3 点)        0
	//   下 (6 点)      +90
	//   左 (9 点)     ±180
	//   上 (12 点)     -90
	//
	// 想让 sweep 绕得更鼓——把外圈 outerRatio 调到 1.0~1.2；
	// 想让进气口更靠下沿——加大 intakeRadiusRatio；
	// 想让进气口偏离正下方——改 intakeAngleDeg。
	// ----------------------------------------------------------------------------

	const intakeRadiusRatio = 0.25; // 终点（进气口）到 panelCenter 的距离比例
	// 红点在风扇右侧时，sweep 第一段已经天然朝右上扫，再加一个"右下侧"控制点会
	// 让曲线先反向往下兜一圈再上来；红点在左侧时则相反，需要这个"右下侧"过渡
	// 把曲线从左半边的起点拉到右半边再爬升，避免直接斜穿风扇。
	const redDotOnRightSide = redDot.x >= panelCenter.x;
	const stops: { radiusRatio: number; angleDeg: number }[] = [
		// 仅红点在左侧时插入"右下侧"过渡点
		...(redDotOnRightSide
			? [
					{ radiusRatio: 1.0, angleDeg: 0 }, // 右侧
				]
			: [
					{ radiusRatio: 0.4, angleDeg: 45 }, // 右下
					{ radiusRatio: 1.0, angleDeg: 0 }, // 右侧
				]),
		{ radiusRatio: 1.2, angleDeg: -90 }, // 上方
		{ radiusRatio: 0.65, angleDeg: 180 }, // 左侧
		{ radiusRatio: 0.35, angleDeg: 135 }, // 左下过渡
		{ radiusRatio: intakeRadiusRatio, angleDeg: 90 }, // 终点方向：+90° = 风扇正下方
	];
	const points: Point2D[] = [redDot];
	for (const stop of stops) {
		const angle = (stop.angleDeg * Math.PI) / 180;
		const radius = startRadius * stop.radiusRatio;
		points.push({
			x: panelCenter.x + Math.cos(angle) * radius,
			y: panelCenter.y + Math.sin(angle) * radius,
		});
	}
	return points;
}

/**
 * 复刻 BezierBubbleView.setupBubbles + Bubble.setControlPoints。
 * 返回 50 个气泡的不变规格；时间线由 sampleBubble 在 rAF 中采样。
 */
export function buildBubbleStage(options: BuildStageOptions): BubbleSpec[] {
	const merged = { ...DEFAULT_OPTIONS, ...options };
	const baseControlPoints = synthesizeControlPath(merged.redDot, merged.panelCenter);
	// 一个 bubble 最迟必须在 (stageWindowMs - stageTailMs) 处完成所有动作。
	const latestFinishMs = Math.max(0, merged.stageWindowMs - merged.stageTailMs);
	const minDurationMs = 200; // 极端裁剪后至少留 200ms 让 bubble 还能看到运动
	const specs: BubbleSpec[] = [];
	for (let i = 0; i < merged.count; i += 1) {
		// setControlPoints：首点照搬，后续点按 jitterMagnitude/index jitter。
		const controlPoints: Point2D[] = [baseControlPoints[0]!];
		for (let index = 1; index < baseControlPoints.length; index += 1) {
			const point = baseControlPoints[index]!;
			const jitter = merged.jitterMagnitude / index;
			controlPoints.push({
				x: randomAroundFloat(point.x, jitter),
				y: randomAroundFloat(point.y, jitter),
			});
		}
		// 1) 起播延迟：先按原版 [0, startDelayMaxMs) 抽，再夹到不能把 duration 挤到 < minDuration。
		const rawStartDelayMs = Math.floor(Math.random() * merged.startDelayMaxMs);
		const startDelayMs = Math.min(rawStartDelayMs, Math.max(0, latestFinishMs - minDurationMs));
		// 2) duration：按原版 base ± jitter 抽，再夹到 [minDuration, latestFinishMs - startDelay]。
		const rawDurationMs = randomAroundInt(merged.durationBaseMs, merged.durationJitterMs);
		const remainingMs = latestFinishMs - startDelayMs;
		const durationMs = Math.max(minDurationMs, Math.min(rawDurationMs, remainingMs));
		specs.push({
			controlPoints,
			startDelayMs,
			durationMs,
			locationEnd: randomAroundFloat(merged.locationEndBase, merged.locationEndJitter),
			radius: randomAroundInt(merged.radiusBase, merged.radiusJitter),
			baseAlpha: randomAroundInt(merged.alphaBase, merged.alphaJitter),
			color: merged.color,
			stageWindowMs: merged.stageWindowMs,
		});
	}
	return specs;
}

export interface BubbleSample {
	/** 是否参与绘制；false 时跳过（未起播 / 已结束）。 */
	visible: boolean;
	x: number;
	y: number;
	radius: number;
	color: string;
	/** 0-1 透明度。 */
	opacity: number;
}

const INVISIBLE: BubbleSample = { visible: false, x: 0, y: 0, radius: 0, color: "", opacity: 0 };

/**
 * 复刻 Bubble.setLocation + onDraw 的可见性逻辑：
 *   - 未到 startDelay 之前 bubble.getX() 仍为 0 ⇒ 不绘制；
 *   - alpha 在最后 10% 线性衰减到 0（原版 setStartDelay = jNextInt+jA-j, duration=j，j=jA*0.1）。
 *
 * AccelerateInterpolator(0.8f)：t^(2*0.8) = t^1.6（原版给 location 用的缓动）。
 */
export function sampleBubble(spec: BubbleSpec, elapsedMs: number): BubbleSample {
	const localMs = elapsedMs - spec.startDelayMs;
	if (localMs <= 0 || localMs > spec.durationMs) return INVISIBLE;
	const linearProgress = localMs / spec.durationMs;
	const easedProgress = Math.pow(linearProgress, 1.6);
	const location = easedProgress * spec.locationEnd;
	const point = bezierPoint(spec.controlPoints, location);
	const fadeStart = 0.9;
	let alphaFactor = 1;
	if (linearProgress > fadeStart) {
		// 后 10% 线性 1→0；用 AccelerateInterpolator() 默认 ^2 做更"骤灭"的衰减。
		const fadeProgress = (linearProgress - fadeStart) / (1 - fadeStart);
		alphaFactor = Math.max(0, 1 - fadeProgress * fadeProgress);
	}
	return {
		visible: true,
		x: point.x,
		y: point.y,
		radius: spec.radius,
		color: spec.color,
		opacity: (spec.baseAlpha / 255) * alphaFactor,
	};
}

/**
 * 给三个 stage 返回耗时上限——主循环用它判断"本 stage 是否跑完"。
 * 原版 onAnimationEnd 收到 AnimatorSet 结束就 setCurrent(x+1)。
 *
 * 现在直接返回 buildBubbleStage 当时使用的 stageWindowMs（所有 bubble 已被夹到
 * startDelay + duration ≤ stageWindowMs - stageTailMs 之内），确保
 * "窗口结束 = 所有 bubble 必定已结束 + 留了 tail 静默时段"。
 */
export function stageMaxDurationMs(specs: readonly BubbleSpec[]): number {
	if (specs.length === 0) return 0;
	return specs[0]!.stageWindowMs;
}
