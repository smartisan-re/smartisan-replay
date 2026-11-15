import { MemoryRouter, Route } from "@sos/router";
import type {} from "./router.api.ts";
import LauncherPage, { route as rootRoute } from "./routes/page";

export default function AppRouter() {
	return (
		<MemoryRouter>
			<Route route={rootRoute} component={LauncherPage} />
		</MemoryRouter>
	);
}
