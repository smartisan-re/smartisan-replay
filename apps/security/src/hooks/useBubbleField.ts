/**
 * 复刻自 com.smartisanos.rotateview.BezierBubbleView 的"分阶段循环喷气泡"行为。
 *
 * 原版要点：
 *   - setupBubbles 一次性创建 a=50 个 Bubble；
 *   - 每个 Bubble 用 ObjectAnimator 跑 location 与 alpha；
 *   - onAnimationEnd 收到 r (location AnimatorSet) 结束就 setCurrent(x+1)，
 *     即顺序切到下一个 stage（TRASH→MEMORY→…）再次 a()，循环至 active=false。
 *
 * SolidJS 版做法：
 *   - bubbleStage 信号：null（未喷）/ stage 名；
 *   - bubbleSpecs 信号：当前 stage 的 50 个 BubbleSpec；
 *   - tickMs 信号：自当前 stage 起播以来的 elapsed；
 *   - rAF 每帧推进 tickMs，越过 stageMaxDurationMs 就切下一个 stage；
 *   - 当 rotateState 离开 cleaning 时（进入 clean_end）整个停止并清空。
 */

import { createRAF } from "@solid-primitives/raf";
import { createEffect, createSignal, onCleanup, untrack } from "solid-js";
import type { RotateState } from "./useRotatePanel";
import type { Point2D } from "./utils/bezier";
import {
	buildBubbleStage,
	stageMaxDurationMs,
	type BubbleSpec,
	type BubbleStage,
} from "./utils/bubble-script";

/** stage 顺序——原版 BezierBubbleView 在 PermissionManager 资源里注册了 TRASH/MEMORY/STORAGE 三阶，
    我们在 App.tsx 也按这个顺序传 dotRefs。 */
export const BUBBLE_STAGES: readonly BubbleStage[] = ["TRASH", "MEMORY", "STORAGE"];

/** 各 stage 颜色——原版 ControllPositionData 字符串首字段；这里挑接近的暖色调。 */
const STAGE_COLORS: Record<BubbleStage, string> = {
	TRASH: "rgb(255,123,52)", // 橙红
	MEMORY: "rgb(255,182,57)", // 暖黄
	STORAGE: "rgb(83,148,255)", // 蓝
};

export interface UseBubbleFieldOptions {
	rotateState: () => RotateState;
	/** 各 stage 对应的目标按钮红点元素，以 stage 名为 key。 */
	dotRefs: () => Record<BubbleStage, HTMLElement | undefined>;
	/** 喷射源容器（一般是 main_rotate_pannel 自身）。所有坐标都换算到它的 client rect。 */
	panelRef: () => HTMLElement | undefined;
	/** SVG 画布元素——坐标系即此元素的局部坐标，需要它把屏幕坐标减回来。 */
	layerRef: () => SVGSVGElement | undefined;
}

export interface BubbleFieldControls {
	/** 当前 stage 的气泡 spec 列表。 */
	specs: () => readonly BubbleSpec[];
	/** 自当前 stage 起播以来已逝时间，BezierLayer 据此驱动各气泡采样。 */
	elapsedMs: () => number;
	/**
	 * 以 stage 名为 key 给出每个 stage 是否已被清除。
	 * UI 用它决定对应红点是否隐藏。cleaning 中逐个填为 true；scan_end 进入时清零。
	 */
	clearedStages: () => Readonly<Record<BubbleStage, boolean>>;
}

export function useBubbleField(options: UseBubbleFieldOptions): BubbleFieldControls {
	const [currentStageIndex, setCurrentStageIndex] = createSignal<number | null>(null);
	const [specs, setSpecs] = createSignal<readonly BubbleSpec[]>([]);

	const fullClearedMap = (): Record<BubbleStage, boolean> => ({
		TRASH: true,
		MEMORY: true,
		STORAGE: true,
	});
	const emptyClearedMap = (): Record<BubbleStage, boolean> => ({
		TRASH: false,
		MEMORY: false,
		STORAGE: false,
	});
	const [clearedStages, setClearedStages] =
		createSignal<Record<BubbleStage, boolean>>(fullClearedMap());

	let stageStartTime = 0;
	const [elapsedMs, setElapsedMs] = createSignal(0);

	function pointFromElement(element: HTMLElement, layer: SVGSVGElement): Point2D {
		const elementRect = element.getBoundingClientRect();
		const layerRect = layer.getBoundingClientRect();
		return {
			x: elementRect.left + elementRect.width / 2 - layerRect.left,
			y: elementRect.top + elementRect.height / 2 - layerRect.top,
		};
	}

	/**
	 * 用红点 DOM 的实际像素尺寸反推 dp 比例。
	 *
	 * 约定：红点直径在 Android 端就是 5dp（与原版 BezierBubbleView.b=5 对应的半径基准是同一刻度），
	 * 因此 dpScale = 红点实测宽度 / 5。这样不用再单独探测 --dp，也避免 CSS calc 探针的边角问题。
	 */
	function readDpScaleFromDot(dot: HTMLElement): number {
		const widthPx = dot.getBoundingClientRect().width;
		return widthPx > 0 ? widthPx / 5 : 1;
	}

	function startStage(stageIndex: number) {
		const layer = options.layerRef();
		const panel = options.panelRef();
		const stageName = BUBBLE_STAGES[stageIndex];
		if (!stageName) {
			setSpecs([]);
			return;
		}
		const targetDot = options.dotRefs()[stageName];
		if (!layer || !panel || !targetDot) {
			setSpecs([]);
			return;
		}
		// 复刻原版：气泡起点 = 按钮红点，终点 = 面板中心（被吸入风扇）。
		// 不是反过来——dex 里 ControllPositionData 的点列首项就是红点位置。
		const redDot = pointFromElement(targetDot, layer);
		const panelCenter = pointFromElement(panel, layer);
		// 原版 BezierBubbleView 里 i=300、b=5、c=2 都是 dp。
		// 我们直接拿红点 DOM 的实测宽度当作 5dp 基准（红点 CSS 高宽确实就是 5dp），
		// 算出 dpScale 后把其它 dp 值乘上去——不再依赖 --dp CSS 变量探测。
		// 注：jitterMagnitude 原版给 300 是基于 ControllPositionData 已经定义好的
		// "螺旋折线"做小幅扰动；我们用 synthesizeControlPath 合成的螺旋路径
		// 长度更短，给 300 会让 jitter 把基础形状彻底覆盖掉，所以降到 60。
		const dpScale = readDpScaleFromDot(targetDot);
		const built = buildBubbleStage({
			redDot,
			panelCenter,
			color: STAGE_COLORS[stageName],
			jitterMagnitude: 60 * dpScale,
			radiusBase: 1.5 * dpScale,
			radiusJitter: 2 * dpScale,
		});
		setSpecs(built);
		stageStartTime = performance.now();
		setElapsedMs(0);
		// 复刻原版：气泡起播的那一帧红点就隐徽——第一批气泡正好从红点位置出发，
		// 看起来是“红点化作气泡飞走”。注意要在读完 readDpScaleFromDot/pointFromElement 之后再标记，
		// 不然 CSS 过渡会把红点缩到 0，bbox 变零之后位置/dpScale 都拿不准。
		setClearedStages((previous) => {
			if (previous[stageName]) return previous;
			return { ...previous, [stageName]: true };
		});
	}

	const [, startLoop, stopLoop] = createRAF((time: number) => {
		const elapsed = time - stageStartTime;
		setElapsedMs(elapsed);
		const stageIndex = untrack(() => currentStageIndex());
		if (stageIndex === null) return;
		const maxDuration = stageMaxDurationMs(untrack(() => specs()));
		// 多给 50ms 缓冲，避免气泡在最后一帧未完成就被切走。
		if (elapsed > maxDuration + 50) {
			// 从下一个开始轮询查找尚未清除的 stage；全部干净则停止喷气泡。
			// （“标记已清除”的动作在 startStage 里随下一个 stage 起播同帧完成。
			// 这里只需要“如果本轮是最后一个未清，那就补一下”——避免出现点在 stage 未走完前
			// 被推进但又未进入下一个 startStage 的中间态。）
			const clearedSnapshot = untrack(() => clearedStages());
			let candidate: number | null = null;
			for (let offset = 1; offset <= BUBBLE_STAGES.length; offset += 1) {
				const probe = (stageIndex + offset) % BUBBLE_STAGES.length;
				const probeName = BUBBLE_STAGES[probe]!;
				if (!clearedSnapshot[probeName]) {
					candidate = probe;
					break;
				}
			}
			if (candidate === null) {
				// 3 个都清完了——停止调度。useRotatePanel 的 cleaningDurationMs 会接手推到 clean_end。
				setCurrentStageIndex(null);
				setSpecs([]);
				stopLoop();
				return;
			}
			setCurrentStageIndex(candidate);
			startStage(candidate);
		}
	});

	createEffect(() => {
		const state = options.rotateState();
		untrack(() => {
			stopLoop();
			if (state === "cleaning") {
				setCurrentStageIndex(0);
				startStage(0);
				startLoop();
			} else {
				setCurrentStageIndex(null);
				setSpecs([]);
				setElapsedMs(0);
				// 扫描结束帧复位所有红点——配合 UI 的"放大入场"动画，让红点在 scan_end 那一刻同步弹回。
				// 注意：clean_end 状态下保持已清除态，让用户能看到"3 个红点都消失了"的清理结果。
				if (state === "scan_end") {
					setClearedStages(emptyClearedMap());
				}
			}
		});
	});

	onCleanup(() => stopLoop());

	return { specs, elapsedMs, clearedStages };
}
