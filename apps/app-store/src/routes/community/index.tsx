import { CommunityApps } from "@sos/app-app-store/community-apps";
import { AppLayout } from "@sos/app-app-store/routes/-components/AppLayout";
import AppItem from "@sos/app-app-store/routes/community/-components/AppItem";
import commonClasses from "@sos/app-app-store/routes/icons/route.module.scss";
import { defineRoute } from "@sos/router";
import classes from "./index.module.scss";

export const route = defineRoute({ path: "/", to: "/community" });

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		communityIndex: typeof route;
	}
}

export default function CommunityRoute() {
	return (
		<AppLayout.Main>
			<AppLayout.MainToolbar content="社区项目" />

			<AppLayout.MainContent class={classes.root}>
				<h4 class={commonClasses.tv_category_title}>复刻</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.tntos_com} />
				</div>

				<h4 class={commonClasses.tv_category_title}>Smartisan 图标</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.smartisan_re_smartisan_theme_ios} />
				</div>
			</AppLayout.MainContent>
		</AppLayout.Main>
	);
}
