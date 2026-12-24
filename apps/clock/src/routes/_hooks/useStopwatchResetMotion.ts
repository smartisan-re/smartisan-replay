import { createComputed, createEffect, createSignal, on, type Accessor } from "solid-js";
import type { StopwatchStatus } from "../../components/StopwatchProvider";

interface StopwatchResetMotion {
	phase: "hold" | "reset";
	progress: number;
}

interface StopwatchResetMotionOptions {
	active: Accessor<boolean>;
	status: Accessor<StopwatchStatus>;
	hand: () => HTMLDivElement;
}

export function useStopwatchResetMotion(options: StopwatchResetMotionOptions) {
	const [motion, setMotion] = createSignal<StopwatchResetMotion | null>(null);

	// 在 DOM 渲染 effect 更新状态属性、移除循环动画之前，捕获实际显示的进度。
	createComputed(
		on([options.active, options.status], ([active, status], previous) => {
			if (!active || status !== "idle") {
				setMotion(null);
				return;
			}
			if (!previous?.[0] || previous[1] === "idle") return;

			const hand = options.hand();
			// 针与阴影使用相同的线性计时动画；只取 CSSAnimation，排除进出场过渡。
			const animation = hand
				.getAnimations({ subtree: true })
				.find((animation) => "animationName" in animation);
			const progress = animation?.effect?.getComputedTiming().progress;
			if (progress == null || !Number.isFinite(progress)) return;
			// 只保存当前圈的起点进度，旋转换算和复位目标由 CSS 决定。
			if (progress === 0) return;

			setMotion({ phase: "hold", progress });
		}),
	);
	createEffect(
		on(motion, (current) => {
			if (current?.phase !== "hold") return;
			const hand = options.hand();
			// DOM 更新为 hold 后提交起点样式；只触发样式计算，不从 rotate 解析角度。
			void getComputedStyle(hand, "::after").rotate;
			setMotion({ ...current, phase: "reset" });
		}),
	);

	function finishReset() {
		if (motion()?.phase === "reset") setMotion(null);
	}

	return { motion, finishReset };
}
