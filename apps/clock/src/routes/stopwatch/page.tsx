import { defineRoute } from "@sos/router";
import { TitleBar } from "@sos/ui";
import { Show } from "solid-js";
import { useStopwatch } from "../../components/StopwatchProvider";
import ClockPageDescription from "../_components/ClockPageDescription";
import ClockPageHeader from "../_components/ClockPageHeader";
import ClockTimeReadout from "../_components/ClockTimeReadout";
import StopwatchActions from "./_components/StopwatchActions";
import StopwatchRecords from "./_components/StopwatchRecords";
import { useScreenWakeLock } from "./_hooks/useScreenWakeLock";
import { useStopwatchDisplayTime } from "./_hooks/useStopwatchDisplayTime";
import { formatStopwatchTime } from "./_utils/time";
import classes from "./page.module.scss";

export const route = defineRoute("/stopwatch");

declare module "@sos/app-clock/router.api.ts" {
	interface ClockRouteRegistry {
		stopwatch: typeof route;
	}
}

export default function StopwatchPage() {
	const stopwatch = useStopwatch();
	const elapsed = useStopwatchDisplayTime();
	const screenWakeLock = useScreenWakeLock();

	return (
		<main>
			<ClockPageHeader>
				<TitleBar
					title="秒表"
					shadow={false}
					endSection={
						<Show when={screenWakeLock.supported}>
							<button
								type="button"
								class={classes.light}
								aria-label="屏幕常亮"
								aria-pressed={screenWakeLock.enabled()}
								onClick={screenWakeLock.toggle}
							/>
						</Show>
					}
				/>
			</ClockPageHeader>
			<ClockPageDescription>
				<ClockTimeReadout time={formatStopwatchTime(elapsed())} label="秒表时间" />
				<div class={classes.separator} aria-hidden="true" />
			</ClockPageDescription>
			<div class={classes.records}>
				<StopwatchRecords records={stopwatch.laps()} elapsed={elapsed()} />
			</div>
			<StopwatchActions
				status={stopwatch.status()}
				onStart={stopwatch.startStopwatch}
				onLap={stopwatch.addLap}
				onReset={stopwatch.resetStopwatch}
				onPause={stopwatch.pauseStopwatch}
				onResume={stopwatch.resumeStopwatch}
			/>
		</main>
	);
}
