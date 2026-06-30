/**
 * 复刻自原版 RotatePannel 的五态状态机
 *
 * @source com/smartisanos/rotateview/RotatePannel.java
 *   - enum d { NONE, SCANNING, SCAN_END, CLEANING, CLEAN_END }
 *   - g() 启动扫描；h() 启动清理；k() 强制 CLEAN_END
 *
 * 本 hook 不渲染任何 DOM，只对外暴露状态以及由状态派生的动画驱动量。
 * 渲染层（App.tsx）只需要：
 *   1. 把 rotateState() 写到 `data-rotate-state` 属性供 CSS 选择器使用
 *   2. 把 progress() / displayedScore() 直接绑到对应文本节点
 *   3. 在 score_group 上挂 onClick={advance}（SCAN_END→CLEANING、CLEAN_END→SCANNING）
 */

import { createRAF } from "@solid-primitives/raf";
import { createTween } from "@solid-primitives/tween";
import { createEffect, createMemo, createSignal, onCleanup, onMount, untrack } from "solid-js";
import {
	CLEANING_COLOR_PALETTE,
	SCANNING_COLOR_PALETTE,
	formatRgb,
	interpolatePalette,
	parseHexColor,
	type RgbTriple,
} from "./utils/color";
import { buildScanScript, sampleScanScript, type ScanScript } from "./utils/scan-script";

export type RotateState = "none" | "scanning" | "scan_end" | "cleaning" | "clean_end";

export interface UseRotatePanelOptions {
	/**
	 * 是否在挂载后自动从 NONE 进入 SCANNING。
	 * 对应原版 MainActivity 进入后立刻调用 RotatePannel.g() 的行为。
	 */
	autoStart?: boolean;

	/**
	 * 扫描动画总时长（毫秒）。
	 * 原版以 `(锚点首尾差 * 100ms)` 计算，全程 0→100 即 10000ms。
	 */
	scanningDurationMs?: number;

	/**
	 * 清理阶段数字进度的总时长（毫秒）。
	 * 对应原版 ScrollingNumbersView 0→100 的同步动画，与扫描一样是 10000ms。
	 * 风扇在进度走完后还会多转 cleaningFanTailMs（原版 j + 2000 中的 +2000）才切 CLEAN_END。
	 */
	cleaningDurationMs?: number;

	/**
	 * 清理进度走完后、进入 CLEAN_END 之前，需要额外保持 cleaning 状态的毫秒数。
	 * 原版 RotateFanView.setRotateAnimatorDuration(j + 2000) 里的“+2000”——让风扇在数字冲到 100
	 * 之后再多转一会儿，给“打钩 + 二次出分”留出缓冲。默认 2000ms。
	 */
	cleaningFanTailMs?: number;

	/**
	 * 扣挥扫描结束展示的分数（SCAN_END）。
	 * 不传时默认使用随机 finalScoreRange（默认 10–90），且每次重新进入 scanning 都会重抽。
	 * 传了则锁定为这个值，不再随机。
	 */
	finalScore?: number;
	/** 随机扫描得分的区间（含两端），finalScore 未传时生效。默认 [10, 90]。 */
	finalScoreRange?: [number, number];

	/**
	 * 清理结束后展示的分数（CLEAN_END）。
	 * 原版清理完成会把分数顶到 100，并切到蓝色 band（>=85）。
	 */
	cleanEndScore?: number;
}

export interface RotatePanelControls {
	rotateState: () => RotateState;
	/** 当前扫描/清理进度 0–100，仅在 scanning/cleaning 状态下更新 */
	progress: () => number;
	/** 滚动中的分数；scan_end / clean_end 时朝 finalScore 收敛 */
	displayedScore: () => number;
	/**
	 * scanning_pie 与文字着色应当使用的 CSS 颜色字符串。
	 * 对应原版 RotatePannel.r 回调里 setColorFilter(int, SRC_ATOP) 实时下发给 scanning_pie 的颜色。
	 */
	accentColor: () => string;
	/**
	 * 当前是否处于 scan-script 的"停顿段"——对应原版 RotateFanView.b() / c() 切换的瞬间。
	 * UI 用它给风扇切到 jitter 动画（小幅匀速旋转，进度数字也在原地踏步）。
	 */
	fanJitter: () => boolean;
	/**
	 * score_group onClick 的统一入口——根据当前状态推进到下一个阶段：
	 *   - SCAN_END  → CLEANING（原版 RotatePannel.4 的 onClick）
	 *   - CLEAN_END → SCANNING（重新扫一轮，含重抽 finalScore）
	 *   - 其它状态 → 忽略
	 */
	advance: () => void;
}

export function useRotatePanel(options: UseRotatePanelOptions = {}): RotatePanelControls {
	const scanningDurationMs = options.scanningDurationMs ?? 10_000;
	const cleaningDurationMs = options.cleaningDurationMs ?? 10_000;
	const cleaningFanTailMs = options.cleaningFanTailMs ?? 2_000;
	const finalScoreRange = options.finalScoreRange ?? [10, 90];
	const lockedFinalScore = options.finalScore;
	const cleanEndScore = options.cleanEndScore ?? 100;

	/**
	 * 从区间 [low, high] 随机抽一个整数分。原版 finalScore 是后台扫描期间累加计算出来的；
	 * 这里是纯 UI demo，随机足以覆盖三个颜色 band（<60 红 / <85 黄 / ≥ 85 蓝）。
	 */
	function rollFinalScore(): number {
		if (lockedFinalScore !== undefined) return lockedFinalScore;
		const [low, high] = finalScoreRange;
		return Math.floor(low + Math.random() * (high - low + 1));
	}

	const [currentFinalScore, setCurrentFinalScore] = createSignal<number>(rollFinalScore());

	const [rotateState, setRotateState] = createSignal<RotateState>("none");
	const [progress, setProgress] = createSignal(0);
	const [fanJitter, setFanJitter] = createSignal(false);

	// progress 驱动：在 scanning / cleaning 状态下用 scan-script 推进。
	// 每次进入 scanning 或 cleaning 时重新生成一条带 3 个停顿段的脚本；rAF 每帧采样一次。
	// 复刻原版 ScrollingNumbersView 由 ValueAnimator.setIntValues(b) 驱动的等时长分段动画。
	let progressStartTime = 0;
	let progressDurationMs = 0;
	let cleaningTailTimer: ReturnType<typeof setTimeout> | null = null;
	let currentScript: ScanScript | null = null;
	const [, startProgressLoop, stopProgressLoop] = createRAF((currentTime: number) => {
		const script = currentScript;
		if (!script) return;
		const elapsedMs = currentTime - progressStartTime;
		const sample = sampleScanScript(script, elapsedMs, progressDurationMs);
		setProgress(sample.progress);
		setFanJitter(sample.isPaused);
		if (sample.finished) {
			stopProgressLoop();
			setFanJitter(false);
			const finishedFrom = rotateState();
			if (finishedFrom === "scanning") setRotateState("scan_end");
			else if (finishedFrom === "cleaning") {
				// 复刻原版：数字补间跑完不立即进 CLEAN_END，让风扇在 100% 还多转 cleaningFanTailMs，
				// 给后续打钩/二次出分留出过渡时间。cleaningTailTimer 由状态 effect 负责清理。
				if (cleaningTailTimer !== null) clearTimeout(cleaningTailTimer);
				cleaningTailTimer = setTimeout(() => {
					cleaningTailTimer = null;
					if (rotateState() === "cleaning") setRotateState("clean_end");
				}, cleaningFanTailMs);
			}
		}
	});

	createEffect(() => {
		const state = rotateState();
		// 注意：@solid-primitives/raf 的 start()/stop() 内部读写自身的 `running` 信号，
		// 若不 untrack 会让本 effect 反向订阅它，进而陷入 setRunning→effect→setRunning 的死循环。
		untrack(() => {
			stopProgressLoop();
			setFanJitter(false);
			// 状态一变就取消未触发的风扇 tail，避免遇到 advance() 等提前跳转时还反戴一下 clean_end。
			if (cleaningTailTimer !== null) {
				clearTimeout(cleaningTailTimer);
				cleaningTailTimer = null;
			}
			if (state === "scanning" || state === "cleaning") {
				// 每次重新进入 scanning 重抽一次 finalScore——这样 clean_end 点击回跳后会看到新分数。
				if (state === "scanning") setCurrentFinalScore(rollFinalScore());
				setProgress(0);
				currentScript = buildScanScript();
				progressStartTime = performance.now();
				progressDurationMs = state === "scanning" ? scanningDurationMs : cleaningDurationMs;
				startProgressLoop();
			} else {
				currentScript = null;
			}
		});
	});

	onCleanup(() => {
		stopProgressLoop();
		if (cleaningTailTimer !== null) {
			clearTimeout(cleaningTailTimer);
			cleaningTailTimer = null;
		}
	});

	// 分数滚动：scan_end / cleaning / clean_end 都朝 finalScore 收敛。
	// 原版 RotatePannel.setScore(int) 在 scanning 完成回调里通过 ScrollingNumbersView 翻牌；
	// 此处用 createTween 替代，保留"匀速过渡"的核心观感。
	const scoreTarget = createMemo<number>(() => {
		const state = rotateState();
		// SCAN_END / CLEANING 中显示扫描得分；CLEAN_END 跳到 100（原版清理完毕分数刷到满分）。
		if (state === "clean_end") return cleanEndScore;
		if (state === "scan_end" || state === "cleaning") return currentFinalScore();
		return 0;
	});
	const displayedScoreRaw = createTween(scoreTarget, { duration: 1000 });
	const displayedScore = createMemo(() => Math.round(displayedScoreRaw()));

	onMount(() => {
		requestAnimationFrame(() => {
			if (options.autoStart !== false) setRotateState("scanning");
		});
	});

	const advance = () => {
		// 状态机推进（对应 RotatePannel.4 的 onClick + clean_end 下的点击重跳）：
		//   scan_end  → cleaning
		//   clean_end → scanning（重新扫一轮，重抽 finalScore）
		const state = rotateState();
		if (state === "scan_end") setRotateState("cleaning");
		else if (state === "clean_end") setRotateState("scanning");
	};

	// accent 颜色：scanning/cleaning 期间按各自色板插值；
	// scan_end / clean_end 跳转到由分数决定的"分数段颜色"（对应原版 RotatePannel.l()）。
	// 原版色板时长为 `progressDuration - 500ms`（RotatePannel.g/h 内 `setDuration(jAbs - 500)`），
	// 所以颜色比数字早 500ms 抵达终点。推进时需要按“当前阶段的 duration”算、
	// 不能写死 10s，否则一旦 scanningDurationMs / cleaningDurationMs 被外部调整，
	// 颜色会和数字进度脱节。
	const COLOR_HEAD_START_MS = 500;
	const colorAdvanceRatioFor = (durationMs: number): number => {
		const effective = Math.max(1, durationMs - COLOR_HEAD_START_MS);
		return durationMs / effective;
	};

	// 分数段颜色：复刻 RotatePannel.l() 内的三段阈值。
	const SCORE_BAND_RED = parseHexColor("#e02d2d"); // 原 -2085587
	const SCORE_BAND_YELLOW = parseHexColor("#ffb726"); // 原 -18650
	const SCORE_BAND_BLUE = parseHexColor("#2575e5"); // 原 -14322203
	const colorForScore = (score: number): RgbTriple => {
		if (score < 60) return SCORE_BAND_RED;
		if (score < 85) return SCORE_BAND_YELLOW;
		return SCORE_BAND_BLUE;
	};

	const accentColor = createMemo<string>(() => {
		const state = rotateState();
		if (state === "clean_end") {
			// 清理结束：分数顶到 cleanEndScore（默认 100），落进蓝色 band。
			return formatRgb(colorForScore(cleanEndScore));
		}
		if (state === "scan_end") {
			return formatRgb(colorForScore(currentFinalScore()));
		}
		if (state === "scanning" || state === "cleaning") {
			const palette = state === "cleaning" ? CLEANING_COLOR_PALETTE : SCANNING_COLOR_PALETTE;
			const stageDurationMs = state === "cleaning" ? cleaningDurationMs : scanningDurationMs;
			const ratio = Math.min(1, (progress() / 100) * colorAdvanceRatioFor(stageDurationMs));
			return formatRgb(interpolatePalette(palette, ratio));
		}
		// NONE：停留在扫描色板起点
		return formatRgb(SCANNING_COLOR_PALETTE[0]!);
	});

	return { rotateState, progress, displayedScore, accentColor, fanJitter, advance };
}
