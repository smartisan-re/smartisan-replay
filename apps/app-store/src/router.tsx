import { Navigate, Route } from "@solidjs/router";
import CommunityRoute from "@sos/app-app-store/routes/community/index.tsx";
import CommunityLayout from "@sos/app-app-store/routes/community/route.tsx";
import { MemoryRouter } from "@sos/ui";
import NotFound from "./routes/-components/NotFound";
import RootLayout from "./routes/__root";
import AppIdRoute from "./routes/community/$appId.tsx";
import IconsLayout from "./routes/icons/route";
import SystemCommonRoute from "./routes/icons/system-common/index";
import SystemIconDetailRoute from "./routes/icons/system/$iconId";
import SystemLayout from "./routes/icons/system/route";
import ThirdPartyIconDetailRoute from "./routes/icons/third-party/$iconId";
import ThirdPartyLayout from "./routes/icons/third-party/route";
import SearchRoute from "./routes/search/index";
import { Services } from "./services";

export default function AppRouter() {
	return (
		<MemoryRouter root={RootLayout}>
			<Route path="/" component={() => <Navigate href="/community" />} />

			<Route path="/icons" component={IconsLayout}>
				<Route path="/" component={() => <Navigate href="/icons/system" />} />
				<Route
					path="/system"
					component={SystemLayout}
					preload={() => {
						void Services.GetSystemIcons.Query();
					}}
				>
					<Route path="/" component={() => null} />
					<Route
						path="/:iconId"
						component={SystemIconDetailRoute}
						preload={({ params }) => {
							if (params.iconId)
								void Services.FindIcon.Query({
									category: "system",
									name: decodeURIComponent(params.iconId),
								});
						}}
					/>
				</Route>
				<Route
					path="/system-common"
					component={SystemCommonRoute}
					preload={() => {
						void Services.GetSystemCommonIconGroups.Query();
					}}
				/>
				<Route
					path="/third-party"
					component={ThirdPartyLayout}
					preload={() => {
						void Services.GetThirdPartyIcons.Query();
					}}
				>
					<Route path="/" component={() => null} />
					<Route
						path="/:iconId"
						component={ThirdPartyIconDetailRoute}
						preload={({ params }) => {
							if (params.iconId)
								void Services.FindIcon.Query({
									category: "thirdParty",
									name: decodeURIComponent(params.iconId),
								});
						}}
					/>
				</Route>
			</Route>

			<Route
				path="/search"
				component={SearchRoute}
				preload={() => {
					void Services.GetSystemIcons.Query();
					void Services.GetThirdPartyIcons.Query();
				}}
			/>

			<Route path="/community" component={CommunityLayout}>
				<Route path="/" component={CommunityRoute} />
				<Route
					path="/:appId"
					component={AppIdRoute}
					preload={({ params }) => {
						if (params.appId)
							void Services.GetCommunityApp.Query({
								id: decodeURIComponent(params.appId),
							});
					}}
				/>
			</Route>

			<Route path="*" component={NotFound} />
		</MemoryRouter>
	);
}
