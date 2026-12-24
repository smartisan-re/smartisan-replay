import { createEffect, createSignal, on, Show } from "solid-js";
import { useStopwatch } from "../../components/StopwatchProvider";
import classes from "./StopwatchStatusIcon.module.scss";

interface StopwatchStatusIconProps {
	active: boolean;
}

export default function StopwatchStatusIcon(props: StopwatchStatusIconProps) {
	const stopwatch = useStopwatch();
	const [feedback, setFeedback] = createSignal<{
		icon: "start" | "pause" | "reset" | "dot";
	}>();

	createEffect(
		on(
			[() => props.active, stopwatch.status, () => stopwatch.laps().length],
			([active, status, lapCount], previous) => {
				// 首次进入、切回页面只同步基准，不播放操作反馈。
				if (!active || !previous?.[0]) {
					setFeedback(undefined);
					return;
				}
				if (status !== previous[1]) {
					setFeedback({
						icon: status === "running" ? "start" : status === "paused" ? "pause" : "reset",
					});
				} else if (lapCount > previous[2]) {
					setFeedback({ icon: "dot" });
				}
			},
		),
	);

	return (
		// 只替换反馈节点，让连续打点也能重新播放 CSS 动画，不重建大钟。
		<Show when={feedback()} keyed>
			{(current) => (
				<div
					class={classes.root}
					data-icon={current.icon}
					aria-hidden="true"
					onAnimationEnd={() => setFeedback(undefined)}
				/>
			)}
		</Show>
	);
}
