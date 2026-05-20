import { MemoryRouter, Route } from "@solidjs/router";
import NotFound from "./routes/-components/NotFound";
import RootLayout from "./routes/__root";
import IconsIndexRoute from "./routes/icons/index";
import IconsLayout from "./routes/icons/route";
import SystemCommonRoute from "./routes/icons/system-common/index";
import SystemIconDetailRoute from "./routes/icons/system/$iconId";
import SystemLayout from "./routes/icons/system/route";
import ThirdPartyIconDetailRoute from "./routes/icons/third-party/$iconId";
import ThirdPartyLayout from "./routes/icons/third-party/route";
import IndexRoute from "./routes/index";
import SearchRoute from "./routes/search/index";

export default function AppRouter() {
	return (
		<MemoryRouter root={RootLayout}>
			<Route path="/" component={IndexRoute} />
			<Route path="/icons" component={IconsLayout}>
				<Route path="/" component={IconsIndexRoute} />
				<Route path="/system" component={SystemLayout}>
					<Route path="/" component={() => null} />
					<Route path="/:iconId" component={SystemIconDetailRoute} />
				</Route>
				<Route path="/system-common" component={SystemCommonRoute} />
				<Route path="/third-party" component={ThirdPartyLayout}>
					<Route path="/" component={() => null} />
					<Route path="/:iconId" component={ThirdPartyIconDetailRoute} />
				</Route>
			</Route>
			<Route path="/search" component={SearchRoute} />
			<Route path="*" component={NotFound} />
		</MemoryRouter>
	);
}
