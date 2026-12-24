import { useMatch } from "@sos/app-clock/router.api.ts";
import { defineRoute } from "@sos/router";
import { TabletColumnsLayout } from "@sos/ui";
import { createMemo, onCleanup, type JSX } from "solid-js";
import { AlarmProvider } from "../components/AlarmProvider";
import { ClockRuntimeProvider } from "../components/ClockRuntimeProvider";
import { StopwatchProvider } from "../components/StopwatchProvider";
import { TimeFormatProvider } from "../components/TimeFormatProvider";
import { TimerProvider } from "../components/TimerProvider";
import { WorldClockProvider } from "../components/WorldClockProvider";
import { releaseRingtone, unlockRingtone } from "../utils/ringtone";
import AlarmRingingPrompt from "./_components/AlarmRingingPrompt";
import { ClockStageHost } from "./_components/ClockPageDescription";
import { ClockPageHeaderHost } from "./_components/ClockPageHeader";
import { MiddleClock, type MiddleClockMode } from "./_components/MiddleClock";
import SideNav from "./_components/SideNav";
import TimerCompletionPrompt from "./_components/TimerCompletionPrompt";
import classes from "./layout.module.scss";

export const route = defineRoute("/");

declare module "@sos/app-clock/router.api.ts" {
	interface ClockRouteRegistry {
		rootLayout: typeof route;
	}
}

interface RootLayoutProps {
	children?: JSX.Element;
}

export default function RootLayout(props: RootLayoutProps) {
	const alarmMatched = useMatch(() => "/alarm");
	const stopwatchMatched = useMatch(() => "/stopwatch");
	const timerMatched = useMatch(() => "/timer");
	const clockMode = createMemo<MiddleClockMode>(() => {
		if (alarmMatched()) return "alarm";
		if (stopwatchMatched()) return "stopwatch";
		if (timerMatched()) return "timer";
		return "worldclock";
	});

	onCleanup(releaseRingtone);

	return (
		<TimeFormatProvider>
			<ClockRuntimeProvider>
				<TabletColumnsLayout.Root
					class={classes.root}
					on:click={{ handleEvent: unlockRingtone, capture: true }}
					on:keydown={{ handleEvent: unlockRingtone, capture: true }}
				>
					<TabletColumnsLayout.FirstColumn class={classes.first_column}>
						<SideNav />
					</TabletColumnsLayout.FirstColumn>

					<TabletColumnsLayout.FirstDivider />

					<TabletColumnsLayout.ThirdColumn class={classes.third_column}>
						<WorldClockProvider>
							<AlarmProvider>
								<StopwatchProvider>
									<TimerProvider>
										<ClockPageHeaderHost class={classes.clock_header}>
											<div class={classes.third_column_inner} data-mode={clockMode()}>
												<ClockStageHost
													class={classes.clock_stage}
													descriptionClass={classes.clock_description}
													clock={
														<div class={classes.clock_holder}>
															<MiddleClock mode={clockMode()} />
														</div>
													}
												>
													{props.children}
												</ClockStageHost>
											</div>
										</ClockPageHeaderHost>
										<AlarmRingingPrompt />
										<TimerCompletionPrompt />
									</TimerProvider>
								</StopwatchProvider>
							</AlarmProvider>
						</WorldClockProvider>
					</TabletColumnsLayout.ThirdColumn>
				</TabletColumnsLayout.Root>
			</ClockRuntimeProvider>
		</TimeFormatProvider>
	);
}
