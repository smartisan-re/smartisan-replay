import { useMatch, useNavigate } from "@sos/app-clock/router.api.ts";
import { TabletColumnsLayout } from "@sos/ui";
import classes from "./SideNav.module.scss";

export default function SideNav() {
	const navigate = useNavigate();

	const routerClockMatched = useMatch(() => "/worldclock");
	const routerAlarmMatched = useMatch(() => "/alarm");
	const routerStopwatchMatched = useMatch(() => "/stopwatch");
	const routerTimerMatched = useMatch(() => "/timer");

	return (
		<nav class={classes.root}>
			<TabletColumnsLayout.Nav.Header>时钟</TabletColumnsLayout.Nav.Header>

			<TabletColumnsLayout.Nav.Item
				startIconProps={{
					class: classes.drawable__selector_tab_worldclock,
				}}
				content="世界时钟"
				onClick={() => {
					navigate({ to: "/worldclock" });
				}}
				aria-current={routerClockMatched() ? "page" : undefined}
				data-active={routerClockMatched() ? "true" : undefined}
			/>

			<TabletColumnsLayout.Nav.Item
				startIconProps={{
					class: classes.drawable__selector_tab_alarm,
				}}
				content="闹钟"
				onClick={() => {
					navigate({ to: "/alarm" });
				}}
				aria-current={routerAlarmMatched() ? "page" : undefined}
				data-active={routerAlarmMatched() ? "true" : undefined}
			/>

			<TabletColumnsLayout.Nav.Item
				startIconProps={{
					class: classes.drawable__selector_tab_stopwatch,
				}}
				content="秒表"
				onClick={() => {
					navigate({ to: "/stopwatch" });
				}}
				aria-current={routerStopwatchMatched() ? "page" : undefined}
				data-active={routerStopwatchMatched() ? "true" : undefined}
			/>

			<TabletColumnsLayout.Nav.Item
				startIconProps={{
					class: classes.drawable__selector_tab_timer,
				}}
				content="计时器"
				onClick={() => {
					navigate({ to: "/timer" });
				}}
				aria-current={routerTimerMatched() ? "page" : undefined}
				data-active={routerTimerMatched() ? "true" : undefined}
			/>
		</nav>
	);
}
