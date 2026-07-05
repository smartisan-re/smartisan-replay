import { Navigate, Route } from "@solidjs/router";
import { MemoryRouter } from "@sos/ui";
import RootLayout from "./routes/__root";
import AboutRoute from "./routes/about";

export default function AppRouter() {
	return (
		<MemoryRouter root={RootLayout}>
			<Route path="/" component={() => <Navigate href="/about" />} />
			<Route path="/about" component={AboutRoute} />
		</MemoryRouter>
	);
}
