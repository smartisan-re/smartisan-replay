/**
 * 扫描/清理的分段进度脚本。
 *
 * 原版 RotatePannel 用一个固定锚点表 `RotatePannel.a = {0,10,20,30,40,50,60,70,80,90,99,100}`，
 * 然后由内部类 `RotatePannel.b#a(int[])`（即 BezierData 旁边那个被混淆成 `b` 的工厂）在每次扫描/清理
 * 启动时插入 3 个"停顿点"——分别落在头/中/尾三个区段内。
 *
 * 停顿点的实现是：在锚点序列里把那个值连写两次，于是 ScrollingNumbersView 的数字动画在那一段就停住不动；
 * 与此同时 RotateFanView 从主旋转切到 jitter 动画，让风扇看起来"停顿但仍在转"。
 *
 * 本文件用纯 JS 复刻这套生成逻辑，并提供一个驱动 helper：根据已用时长返回当前进度与
 * 是否正处于停顿段。
 *
 * @source com/smartisanos/rotateview/RotatePannel.java#b#a(int[])
 */

/**
 * 原版静态锚点表 RotatePannel.a。
 */
export const SCAN_ANCHORS: readonly number[] = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99, 100];

export interface ScanScript {
	/** 经过插值后的 0..100 序列，长度 = anchors.length + 3。 */
	values: readonly number[];
	/**
	 * 每对相邻 values[i] == values[i+1] 的 i 列表（即停顿段在 values 中的起始下标），
	 * 长度始终为 3。可用于 UI 显示分段调试。
	 */
	pauseSegmentIndices: readonly number[];
}

/**
 * 构造一条新的扫描脚本。每次结果不同（含随机数）。
 *
 * 复刻 RotatePannel.b#a(int[]) 的步骤：
 *   1. 在 i2 = 0/1/2 三个区段里各挑一个锚点下标
 *      nextAnchorIndex = random(0..1) + i2 * 3 + 1，对应 {1或2, 4或5, 7或8}；
 *   2. 在 [anchors[idx]+1, anchors[idx+1]-1] 内随机选一个 pauseValue；
 *   3. 重新生成 values：遍历 anchors，遇到"pauseValue 严格落在 anchors[i]..anchors[i+1] 之间"
 *      的位置时，写入两遍 pauseValue 而不再写 anchors[i]；否则写 anchors[i]。
 */
export function buildScanScript(): ScanScript {
	const anchors = SCAN_ANCHORS;
	const pauseValues: number[] = [];
	for (let thirdIndex = 0; thirdIndex < 3; thirdIndex++) {
		// 复刻 `int iNextInt = random.nextInt(2) + (i2 * 3) + 1;`
		const nextAnchorIndex = Math.floor(Math.random() * 2) + thirdIndex * 3 + 1;
		const segmentWidth = anchors[nextAnchorIndex + 1]! - anchors[nextAnchorIndex]!;
		// 复刻 `int iRandom = (int)(Math.random() * i4)`，若取到 0 或 i4 则退化为 1。
		const rawOffset = Math.floor(Math.random() * segmentWidth);
		const offsetInSegment = rawOffset !== 0 && rawOffset !== segmentWidth ? rawOffset : 1;
		pauseValues.push(anchors[nextAnchorIndex]! + offsetInSegment);
	}

	const values: number[] = [];
	const pauseSegmentIndices: number[] = [];
	let pauseCursor = 0;
	for (let anchorIndex = 0; anchorIndex < anchors.length; anchorIndex++) {
		const currentAnchor = anchors[anchorIndex]!;
		const nextAnchor = anchors[anchorIndex + 1];
		const candidatePause = pauseValues[pauseCursor];
		const isPauseHere =
			pauseCursor < pauseValues.length &&
			nextAnchor !== undefined &&
			candidatePause !== undefined &&
			currentAnchor < candidatePause &&
			nextAnchor > candidatePause;
		if (isPauseHere) {
			// 原代码：连写两遍 → 形成"原地踏步"段
			pauseSegmentIndices.push(values.length);
			values.push(candidatePause!);
			values.push(candidatePause!);
			pauseCursor++;
		} else {
			values.push(currentAnchor);
		}
	}

	return { values, pauseSegmentIndices };
}

export interface ScanScriptSample {
	/** 当前展示的整数进度 0..100 */
	progress: number;
	/** 当前是否处于"停顿段"（两端 values 相等）；UI 据此决定风扇是否进入 jitter */
	isPaused: boolean;
	/** 整段播放是否已结束 */
	finished: boolean;
}

/**
 * 把 script 在 [0, totalDurationMs] 内匀速展开为一个时间点的样本。
 *
 * 原版 ScrollingNumbersView 用 `ValueAnimator.setIntValues(b)` + `setDuration(jAbs)`，
 * jAbs = |b[0] - b[last]| * 100；段间按 ValueAnimator 默认的"每段等时长"切分。
 */
export function sampleScanScript(
	script: ScanScript,
	elapsedMs: number,
	totalDurationMs: number,
): ScanScriptSample {
	const segmentCount = script.values.length - 1;
	if (segmentCount <= 0) {
		return { progress: script.values[0] ?? 0, isPaused: false, finished: true };
	}
	// 兜底：rAF 首帧的 timestamp 偶尔会比 performance.now() 还早几毫秒，导致 elapsed 短暂为负；
	// 不护住会让 segmentIndex 落到 -1，fromValue/toValue 取到 undefined，最终把 NaN 写进 progress 信号。
	if (elapsedMs <= 0) {
		return { progress: script.values[0] ?? 0, isPaused: false, finished: false };
	}
	if (totalDurationMs <= 0) {
		return {
			progress: script.values[script.values.length - 1]!,
			isPaused: false,
			finished: true,
		};
	}
	if (elapsedMs >= totalDurationMs) {
		return {
			progress: script.values[script.values.length - 1]!,
			isPaused: false,
			finished: true,
		};
	}
	const segmentDurationMs = totalDurationMs / segmentCount;
	const segmentIndex = Math.min(segmentCount - 1, Math.floor(elapsedMs / segmentDurationMs));
	const segmentStartMs = segmentIndex * segmentDurationMs;
	const localRatio = (elapsedMs - segmentStartMs) / segmentDurationMs;
	const fromValue = script.values[segmentIndex]!;
	const toValue = script.values[segmentIndex + 1]!;
	const interpolated = fromValue + (toValue - fromValue) * localRatio;
	return {
		progress: Math.round(interpolated),
		isPaused: fromValue === toValue,
		finished: false,
	};
}
