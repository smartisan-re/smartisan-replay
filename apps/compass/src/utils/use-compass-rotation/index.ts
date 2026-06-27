import { createSignal, onCleanup, onMount } from "solid-js";
import { Degree } from "./degree";
import { type DirectionName, getDirection } from "./direction";
import { Hub } from "./hub";

export type { DirectionName };

const HIGHLIGHT_COEF = 0.2;

/**
 * 复刻 `CompassView.getHighlightRotation()`：基于 stableDegree 的三角波微抖动。
 * stableDegree 仍为初始哨兵值（Number.MAX_VALUE）时返回 0。
 */
function computeHighlightRotation(dialDegree: number, stableDegree: number): number {
	if (stableDegree === Number.MAX_VALUE) return 0;
	const delta = (((dialDegree - stableDegree) % 360) + 360) % 360;
	if (delta <= 90) return delta * HIGHLIGHT_COEF;
	if (delta <= 270) return (180 - delta) * HIGHLIGHT_COEF;
	if (delta >= 360) return 0;
	return (delta - 360) * HIGHLIGHT_COEF;
}

export interface CompassRotationApi {
	/** 当前刻度盘旋转角度（CW 正，0..360），可直接用于 CSS `rotate()`。 */
	dialAngle: () => number;
	/** 背景刻度盘 / 中心 / 高光层的微抖动角度（CW 正，约 ±18°）。 */
	highlightAngle: () => number;
	/** 四舍五入后的设备朝向（0..359）。 */
	headingAngle: () => number;
	/** 8 方位名称。 */
	directionName: () => DirectionName;
	/** 绑定到「监听鼠标移动」根元素的 ref。 */
	bindRoot: (el: HTMLElement) => void;
	/** 绑定到「作为角度参考中心」元素的 ref。 */
	bindCenter: (el: HTMLElement) => void;
}

/**
 * 把鼠标位置当作传感器输入，复刻锤子指南针的 Filter→Shake→Predit 管线，
 * 每帧通过 requestAnimationFrame 推进物理弹簧仿真。
 */
export function createCompassRotation(): CompassRotationApi {
	const [dialAngle, setDialAngle] = createSignal(0);
	const [stableDegree, setStableDegree] = createSignal(Number.MAX_VALUE);

	const hub = new Hub();

	let rootEl: HTMLElement | undefined;
	let centerEl: HTMLElement | undefined;

	// 最近一次鼠标相对中心点的角度（-180..180，顶部 0，逆时针为正；
	// 与 Android `SensorManager.getOrientation` 输出的 azimuth 同语义）。
	let latestRawAngle = 0;
	// 鼠标是否在 root 内：决定每帧喂入 latestRawAngle 还是 0。
	let mouseInside = false;
	let rafId = 0;

	const updateRawAngleFromMouse = (event: MouseEvent): void => {
		if (!centerEl) return;
		const rect = centerEl.getBoundingClientRect();
		const centerX = rect.left + rect.width / 2;
		const centerY = rect.top + rect.height / 2;
		const deltaX = event.clientX - centerX;
		const deltaY = event.clientY - centerY;
		// atan2(-dx, -dy)：顶部为 0、逆时针为正
		const degree = (Math.atan2(-deltaX, -deltaY) * 180) / Math.PI;
		// 归一到 (-180, 180]
		latestRawAngle = degree > 180 ? degree - 360 : degree;
	};

	const handleMove = (event: MouseEvent): void => {
		mouseInside = true;
		updateRawAngleFromMouse(event);
	};

	const handleEnter = (event: MouseEvent): void => {
		mouseInside = true;
		updateRawAngleFromMouse(event);
	};

	const handleLeave = (): void => {
		mouseInside = false;
	};

	const tick = (now: number): void => {
		// 原 Sensor 以 ~50Hz 恒定推送；这里每帧喂数据保持同样节奏：
		// 鼠标在区域内 → 喂最新角度；鼠标离开 → 喂 0，让弹簧自然回到北。
		const rawAngle = mouseInside ? latestRawAngle : 0;
		const sample = new Degree(rawAngle, now);
		// 与原 Sensor 一致：raw azimuth 同时作为 targetDegree，便于下游展示/调试。
		sample.targetDegree = rawAngle;
		hub.receive(sample);
		const result = hub.degree(now);
		setDialAngle(result.degree);
		setStableDegree(result.stableDegree);
		rafId = requestAnimationFrame(tick);
	};

	onMount(() => {
		if (!rootEl) return;
		rootEl.addEventListener("mousemove", handleMove);
		rootEl.addEventListener("mouseenter", handleEnter);
		rootEl.addEventListener("mouseleave", handleLeave);
		rafId = requestAnimationFrame(tick);
	});

	onCleanup(() => {
		if (rootEl) {
			rootEl.removeEventListener("mousemove", handleMove);
			rootEl.removeEventListener("mouseenter", handleEnter);
			rootEl.removeEventListener("mouseleave", handleLeave);
		}
		if (rafId) cancelAnimationFrame(rafId);
	});

	const headingAngle = (): number => {
		// 与原 `CompassActivity.updateDegree()` 的 `(int) degree.getDegree()` 一致：
		// 对非负角度等价于 trunc，避免 Math.round 把 359.6 抬到 360→0→显示 359°。
		const dialInt = Math.trunc(dialAngle()) % 360;
		return getDirection(dialInt).angle;
	};
	const directionName = (): DirectionName => {
		const dialInt = Math.trunc(dialAngle()) % 360;
		return getDirection(dialInt).name;
	};
	const highlightAngle = (): number => computeHighlightRotation(dialAngle(), stableDegree());

	return {
		dialAngle,
		highlightAngle,
		headingAngle,
		directionName,
		bindRoot: (el) => {
			rootEl = el;
		},
		bindCenter: (el) => {
			centerEl = el;
		},
	};
}
