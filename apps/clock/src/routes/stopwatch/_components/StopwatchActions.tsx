import { Show } from "solid-js";
import type { StopwatchStatus } from "../../../components/StopwatchProvider";
import classes from "./StopwatchActions.module.scss";

interface StopwatchActionsProps {
	status: StopwatchStatus;
	onStart: () => void;
	onLap: () => void;
	onReset: () => void;
	onPause: () => void;
	onResume: () => void;
}

export default function StopwatchActions(props: StopwatchActionsProps) {
	return (
		<div class={classes.root} data-status={props.status}>
			<Show
				when={props.status === "idle"}
				fallback={
					<>
						<button
							type="button"
							class={classes.left}
							aria-label={props.status === "running" ? "打点" : "复位"}
							onClick={() => (props.status === "running" ? props.onLap() : props.onReset())}
						/>
						<button
							type="button"
							class={classes.right}
							aria-label={props.status === "running" ? "暂停" : "继续"}
							onClick={() => (props.status === "running" ? props.onPause() : props.onResume())}
						/>
					</>
				}
			>
				<button type="button" class={classes.start} onClick={props.onStart}>
					开始计时
				</button>
			</Show>
		</div>
	);
}
