import { createComputed, createEffect, createSignal, on, type Accessor } from "solid-js";
import type { TimerStatus } from "../../components/TimerProvider";

interface TimerResetMotion {
	phase: "hold" | "reset";
	progress: number;
	durationMs: number;
}

interface TimerResetMotionOptions {
	active: Accessor<boolean>;
	status: Accessor<TimerStatus>;
	hand: () => HTMLDivElement;
}

export function useTimerResetMotion(options: TimerResetMotionOptions) {
	const [motion, setMotion] = createSignal<TimerResetMotion | null>(null);

	// 在 DOM 移除倒计时动画之前，捕获实际显示的位置。
	createComputed(
		on([options.active, options.status], ([active, status], previous) => {
			if (!active || status !== "idle") {
				setMotion(null);
				return;
			}
			if (!previous?.[0] || (previous[1] !== "running" && previous[1] !== "paused")) return;

			const hand = options.hand();
			// 针与阴影共享线性倒计时进度；排除进出场过渡，不读取动画 rotate。
			const animation = hand
				.getAnimations({ subtree: true })
				.find((animation) => "animationName" in animation);
			const progress = animation?.effect?.getComputedTiming().progress;
			if (progress == null || !Number.isFinite(progress)) return;
			// 角度仅用于保留原版复位时长分档，不再传给 CSS 驱动旋转。
			const angle = (1 - progress) * 360;
			// 保留满刻度的 360°，复位时回退完整一圈，不取模归零。
			if (angle === 0) return;
			// 原版按当前分钟数分档：10、25、40 分钟对应 60、150、240 度。
			const durationMs = angle < 60 ? 60 : angle < 150 ? 100 : angle < 240 ? 120 : 150;

			setMotion({ phase: "hold", progress, durationMs });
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
