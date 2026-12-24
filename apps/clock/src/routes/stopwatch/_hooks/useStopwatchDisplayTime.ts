import { createComputed, createSignal, on, onCleanup } from "solid-js";
import { useStopwatch } from "../../../components/StopwatchProvider";

export function useStopwatchDisplayTime() {
	const stopwatch = useStopwatch();
	const [elapsed, setElapsed] = createSignal(stopwatch.elapsed());

	createComputed(
		on([stopwatch.status, stopwatch.laps], ([status]) => {
			// 状态变化和打点先同步一次，避免显示时间早于新记录。
			setElapsed(stopwatch.elapsed());
			if (status !== "running") return;

			let frame: number;
			function updateElapsed() {
				setElapsed(stopwatch.elapsed());
				frame = requestAnimationFrame(updateElapsed);
			}
			frame = requestAnimationFrame(updateElapsed);
			onCleanup(() => cancelAnimationFrame(frame));
		}),
	);

	return elapsed;
}
