import { Navigate } from "@sos/app-weather/router.api.ts";
import CityWeatherPage, { route as cityRoute } from "@sos/app-weather/routes/[cityId]/page.tsx";
import { defineRoute, MemoryRouter, Route } from "@sos/router";
import { cities } from "./city-state";
import { DEFAULT_CITY } from "./preset-cities.ts";
import RootLayout from "./routes/layout.tsx";
import { Services } from "./services";

const rootRoute = defineRoute("/");

declare module "@sos/app-weather/router.api.ts" {
	interface WeatherRouteRegistry {
		root: typeof rootRoute;
	}
}

export default function AppRouter() {
	return (
		<MemoryRouter root={RootLayout}>
			<Route
				route={rootRoute}
				component={() => (
					<Navigate href={{ to: "/:cityId", params: { cityId: DEFAULT_CITY.id } }} />
				)}
			/>
			<Route
				route={cityRoute}
				component={CityWeatherPage}
				preload={({ params }) => {
					const city = cities().find((candidate) => candidate.id === params.cityId) ?? DEFAULT_CITY;
					void Services.GetWeather.Query({ city });
				}}
			/>
		</MemoryRouter>
	);
}
