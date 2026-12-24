import { defineRoute } from "@sos/router";
import { TitleBar } from "@sos/ui";
import { useTimer } from "../../components/TimerProvider";
import ClockPageDescription from "../_components/ClockPageDescription";
import ClockPageHeader from "../_components/ClockPageHeader";
import ClockTimeReadout from "../_components/ClockTimeReadout";
import TimerBottomControl from "./_components/TimerBottomControl";
import { formatTimerTime } from "./_utils/time";
import classes from "./page.module.scss";

export const route = defineRoute("/timer");

declare module "@sos/app-clock/router.api.ts" {
	interface ClockRouteRegistry {
		timer: typeof route;
	}
}

export default function TimerPage() {
	const timer = useTimer();

	return (
		<main>
			<ClockPageHeader>
				<TitleBar title="计时器" shadow={false} />
			</ClockPageHeader>
			<ClockPageDescription>
				<ClockTimeReadout time={formatTimerTime(timer.remaining())} label="剩余时间" />
				<div class={classes.separator} aria-hidden="true" />
			</ClockPageDescription>
			<TimerBottomControl
				status={timer.status()}
				remainingSeconds={timer.remaining() / 1000}
				onAdjustmentStart={timer.beginAdjustment}
				onValueChange={timer.setAdjustmentSeconds}
				onAdjustmentEnd={timer.finishAdjustment}
				onReset={timer.resetTimer}
				onPause={timer.pauseTimer}
				onResume={timer.resumeTimer}
			/>
		</main>
	);
}
