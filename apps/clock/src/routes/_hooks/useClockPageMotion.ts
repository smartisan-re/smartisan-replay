import {
	batch,
	createComputed,
	createEffect,
	createSignal,
	on,
	onCleanup,
	type Accessor,
} from "solid-js";
import type { MiddleClockMode } from "../_components/MiddleClock";

interface ClockPageMotionOptions {
	mode: Accessor<MiddleClockMode>;
	stopwatchRunning: Accessor<boolean>;
	timerRunning: Accessor<boolean>;
	root: () => HTMLDivElement | undefined;
}

export function useClockPageMotion(options: ClockPageMotionOptions) {
	const [mode, setMode] = createSignal(options.mode());
	const [phase, setPhase] = createSignal<"prepare" | "enter" | "leave">();
	const [stopwatchRunning, setStopwatchRunning] = createSignal(false);
	const [timerRunning, setTimerRunning] = createSignal(false);

	function enterMode(nextMode: MiddleClockMode) {
		const returning = nextMode === mode() && phase() === "leave";
		setMode(nextMode);
		// 完整入场先建立起点；离场中返回只改变目标，不重置显示位置。
		setPhase(returning ? "enter" : "prepare");
		setStopwatchRunning(nextMode === "stopwatch" && options.stopwatchRunning());
		setTimerRunning(nextMode === "timer" && options.timerRunning());
	}

	createEffect(
		on([mode, phase], ([, motion]) => {
			const root = options.root();
			if (!root || !motion) return;
			if (motion === "prepare") {
				// 指针和装饰层共同建立隐藏起点，首次挂载也复用这一阶段。
				root.getBoundingClientRect();
				setPhase("enter");
				return;
			}
			let cancelled = false;
			async function waitForTransitions(element: HTMLDivElement) {
				while (!cancelled) {
					// 各页面统一排除计时动画和 rotate，走秒与复位不参与进出场收尾。
					const transitions = element
						.getAnimations({ subtree: true })
						.filter(
							(animation) =>
								"transitionProperty" in animation &&
								animation.transitionProperty !== "rotate" &&
								animation.playState !== "finished" &&
								animation.playState !== "idle",
						);
					if (transitions.length === 0) {
						finishMotion();
						return;
					}
					await Promise.allSettled(transitions.map((transition) => transition.finished));
				}
			}
			onCleanup(() => {
				cancelled = true;
			});
			// DOM 更新后直接读取实际过渡，无需再延后一帧。
			void waitForTransitions(root);
		}),
	);

	createComputed(
		on(options.mode, (requestedMode, previous) => {
			const currentMode = mode();
			if (requestedMode === currentMode) {
				// 首次显示或离场中返回当前页面，重新播放入场。
				if (previous === undefined || phase() === "leave") {
					enterMode(currentMode);
				}
				return;
			}
			// 连续切换到其他页面时不重启离场动画，结束时读取最新目标。
			if (phase() === "leave") return;
			setStopwatchRunning(currentMode === "stopwatch" && options.stopwatchRunning());
			setTimerRunning(currentMode === "timer" && options.timerRunning());
			setPhase("leave");
		}),
	);

	function finishMotion() {
		batch(() => {
			if (phase() === "leave") {
				enterMode(options.mode());
			} else {
				setPhase(undefined);
			}
		});
	}

	return {
		mode,
		phase,
		stopwatchRunning,
		timerRunning,
	};
}
