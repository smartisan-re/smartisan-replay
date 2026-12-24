import { Navigate } from "@sos/app-app-store/router.api.ts";
import CommunityRoute from "@sos/app-app-store/routes/community/index.tsx";
import CommunityLayout from "@sos/app-app-store/routes/community/route.tsx";
import { defineRoute, MemoryRouter, Route } from "@sos/router";
import NotFound, { route as notFoundRoute } from "./routes/-components/NotFound";
import RootLayout, { route as rootRoute } from "./routes/__root";
import AppIdRoute, { route as communityAppRoute } from "./routes/community/$appId.tsx";
import { route as communityIndexRoute } from "./routes/community/index.tsx";
import { route as communityRoute } from "./routes/community/route.tsx";
import IconsLayout, { route as iconsRoute } from "./routes/icons/route";
import SystemCommonRoute, { route as systemCommonRoute } from "./routes/icons/system-common/index";
import SystemPage, { route as systemRoute } from "./routes/icons/system/route";
import ThirdPartyPage, { route as thirdPartyRoute } from "./routes/icons/third-party/route";
import SearchRoute, { route as searchRoute } from "./routes/search/index";
import { Services } from "./services";

const iconsIndexRoute = defineRoute({ path: "/", to: "/icons" });

export default function AppRouter() {
	return (
		<MemoryRouter root={RootLayout}>
			<Route route={rootRoute} component={() => <Navigate href={{ to: "/community" }} />} />

			<Route route={iconsRoute} component={IconsLayout}>
				<Route
					route={iconsIndexRoute}
					component={() => <Navigate href={{ to: "/icons/system" }} />}
				/>
				<Route
					route={systemRoute}
					component={SystemPage}
					preload={() => {
						void Services.GetSystemIcons.Query();
					}}
				/>
				<Route
					route={systemCommonRoute}
					component={SystemCommonRoute}
					preload={() => {
						void Services.GetSystemCommonIconGroups.Query();
					}}
				/>
				<Route
					route={thirdPartyRoute}
					component={ThirdPartyPage}
					preload={() => {
						void Services.GetThirdPartyIcons.Query();
					}}
				/>
			</Route>

			<Route
				route={searchRoute}
				component={SearchRoute}
				preload={() => {
					void Services.GetSystemIcons.Query();
					void Services.GetThirdPartyIcons.Query();
				}}
			/>

			<Route route={communityRoute} component={CommunityLayout}>
				<Route route={communityIndexRoute} component={CommunityRoute} />
				<Route
					route={communityAppRoute}
					component={AppIdRoute}
					preload={({ params }) => {
						if (params.appId)
							void Services.GetCommunityApp.Query({
								id: decodeURIComponent(params.appId),
							});
					}}
				/>
			</Route>

			<Route route={notFoundRoute} component={NotFound} />
		</MemoryRouter>
	);
}
