import { Navigate } from "@sos/app-phone/router.api.ts";
import { defineRoute, MemoryRouter, Route } from "@sos/router";
import CallLogPage, { route as callLogIndexRoute } from "./routes/call-log/all.tsx";
import CallLogLayout, { route as callLogRoute } from "./routes/call-log/layout";
import MissedCallLogPage, { route as missedCallLogRoute } from "./routes/call-log/missed.tsx";
import ContactsPage, { route as contactsIndexRoute } from "./routes/contacts/all.tsx";
import ContactGroupsPage, { route as contactGroupsRoute } from "./routes/contacts/groups.tsx";
import ContactsLayout, { route as contactsRoute } from "./routes/contacts/layout";
import DialpadPage, { route as dialpadRoute } from "./routes/dialpad/page";
import FavoritesPage, { route as favoritesRoute } from "./routes/favorites/page";
import RootLayout from "./routes/layout";

const rootRoute = defineRoute("/");

declare module "@sos/app-phone/router.api.ts" {
	interface PhoneRouteRegistry {
		root: typeof rootRoute;
	}
}

export default function AppRouter() {
	return (
		<MemoryRouter root={RootLayout}>
			<Route route={rootRoute} component={() => <Navigate href={{ to: "/dialpad" }} />} />
			<Route route={callLogRoute} component={CallLogLayout}>
				<Route route={callLogIndexRoute} component={CallLogPage} />
				<Route route={missedCallLogRoute} component={MissedCallLogPage} />
			</Route>
			<Route route={contactsRoute} component={ContactsLayout}>
				<Route route={contactsIndexRoute} component={ContactsPage} />
				<Route route={contactGroupsRoute} component={ContactGroupsPage} />
			</Route>
			<Route route={dialpadRoute} component={DialpadPage} />
			<Route route={favoritesRoute} component={FavoritesPage} />
		</MemoryRouter>
	);
}
