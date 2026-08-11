import { Navigate } from "@sos/app-settings/router.api.ts";
import { defineRoute, MemoryRouter, Route } from "@sos/router";
import RootLayout from "./routes/__root";
import AboutRoute, { route as aboutRoute } from "./routes/about";

const rootRoute = defineRoute("/");

declare module "@sos/app-settings/router.api.ts" {
	interface SettingsRouteRegistry {
		root: typeof rootRoute;
	}
}

export default function AppRouter() {
	return (
		<MemoryRouter root={RootLayout}>
			<Route route={rootRoute} component={() => <Navigate href={{ to: "/about" }} />} />
			<Route route={aboutRoute} component={AboutRoute} />
		</MemoryRouter>
	);
}
