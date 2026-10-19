import { Navigate } from "@sos/app-clock/router.api.ts";
import { defineRoute } from "@sos/router";

export const route = defineRoute("/");

declare module "@sos/app-clock/router.api.ts" {
	interface ClockRouteRegistry {
		root: typeof route;
	}
}

export default function RootPage() {
	return <Navigate href={{ to: "/worldclock" }} />;
}
