import { MemoryRouter, Route } from "@sos/router";
import AlarmPage, { route as alarmRoute } from "./routes/alarm/page.tsx";
import RootLayout, { route as rootLayoutRoute } from "./routes/layout.tsx";
import RootPage, { route as rootRoute } from "./routes/page.tsx";
import StopwatchPage, { route as stopwatchRoute } from "./routes/stopwatch/page.tsx";
import TimerPage, { route as timerRoute } from "./routes/timer/page.tsx";
import WorldClockPage, { route as worldClockRoute } from "./routes/worldclock/page.tsx";

export default function AppRouter() {
	return (
		<MemoryRouter>
			<Route route={rootLayoutRoute} component={RootLayout}>
				<Route route={rootRoute} component={RootPage} />
				<Route route={worldClockRoute} component={WorldClockPage} />
				<Route route={alarmRoute} component={AlarmPage} />
				<Route route={stopwatchRoute} component={StopwatchPage} />
				<Route route={timerRoute} component={TimerPage} />
			</Route>
		</MemoryRouter>
	);
}
