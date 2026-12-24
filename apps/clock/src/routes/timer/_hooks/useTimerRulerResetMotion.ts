import { createComputed, createEffect, createSignal, on, type Accessor } from "solid-js";
import type { TimerStatus } from "../../../components/TimerProvider";

interface RulerResetMotion {
	phase: "hold" | "reset";
	progress: number;
}

interface RulerResetMotionOptions {
	status: Accessor<TimerStatus>;
	tape: () => HTMLDivElement;
}

export function useTimerRulerResetMotion(options: RulerResetMotionOptions) {
	const [motion, setMotion] = createSignal<RulerResetMotion | null>(null);

	createComputed(
		on(options.status, (status, previous) => {
			if (status !== "idle") {
				setMotion(null);
				return;
			}
			if (previous !== "running" && previous !== "paused") return;
			const tape = options.tape();
			// 在 DOM 移除倒计时动画之前捕获进度，不解析 Safari 的动画 translate。
			const animation = tape.getAnimations().find((animation) => "animationName" in animation);
			const progress = animation?.effect?.getComputedTiming().progress;
			if (progress == null || !Number.isFinite(progress)) return;
			if (progress === 1) return;
			setMotion({ phase: "hold", progress });
		}),
	);

	createEffect(
		on(motion, (current) => {
			if (current?.phase !== "hold") return;
			const tape = options.tape();
			// 先提交静止起点，再让 CSS transition 返回零；不读取或重复声明过渡时长。
			void getComputedStyle(tape).translate;
			setMotion({ ...current, phase: "reset" });
		}),
	);

	function finishReset() {
		setMotion(null);
	}

	return { motion, finishReset };
}
