import type { TimerStatus } from "../../../components/TimerProvider";
import classes from "./TimerBottomControl.module.scss";
import TimerRuler from "./TimerRuler";

interface TimerBottomControlProps {
	status: TimerStatus;
	remainingSeconds: number;
	onAdjustmentStart: () => void;
	onValueChange: (totalSeconds: number) => void;
	onAdjustmentEnd: () => void;
	onReset: () => void;
	onPause: () => void;
	onResume: () => void;
}

export default function TimerBottomControl(props: TimerBottomControlProps) {
	return (
		<div class={classes.root} data-status={props.status}>
			<p class={classes.hint}>拖动滑轮开始计时</p>
			<div class={classes.controls}>
				<button
					type="button"
					class={classes.reset}
					aria-label="复位"
					disabled={props.status !== "paused"}
					onClick={props.onReset}
				/>
				<TimerRuler
					value={props.remainingSeconds}
					status={props.status}
					onAdjustmentStart={props.onAdjustmentStart}
					onValueChange={props.onValueChange}
					onAdjustmentEnd={props.onAdjustmentEnd}
				/>
				<button
					type="button"
					class={classes.pause}
					aria-label={props.status === "paused" ? "继续" : "暂停"}
					disabled={props.status !== "running" && props.status !== "paused"}
					onClick={() => (props.status === "running" ? props.onPause() : props.onResume())}
				/>
			</div>
		</div>
	);
}
