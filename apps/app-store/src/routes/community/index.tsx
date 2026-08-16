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
					<AppItem app={CommunityApps.mangi11_smartisan_music} />
					<AppItem app={CommunityApps.mangi11_smartisan_clock} />
					<AppItem app={CommunityApps.mangi11_smartisan_weather} />
					<AppItem app={CommunityApps.people11_smartisanos_app_port} />
					<AppItem app={CommunityApps.rianlu_smartisan_launcher} />
					<AppItem app={CommunityApps.rianlu_handshaker} />
					<AppItem app={CommunityApps.luospp_music_player} />
				</div>

				<h4 class={commonClasses.tv_category_title}>Smartisan 图标</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.smartisan_re_smartisan_theme_ios} />
					<AppItem app={CommunityApps.sunbelife_snowboard_iconpack} />
					<AppItem app={CommunityApps.kujicheng_smartisan_theme_huawei} />
				</div>

				<h4 class={commonClasses.tv_category_title}>Smartisan 壁纸</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.com_tooyoung_smartisanwallpaper} />
				</div>

				<h4 class={commonClasses.tv_category_title}>玩机</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.cashewteam_tnt_anywhere} />
					<AppItem app={CommunityApps.sangluocn_onestep4} />
					<AppItem app={CommunityApps.yunquk_tnt_go_toolbox} />
				</div>

				<h4 class={commonClasses.tv_category_title}>其他</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.reed_soul_smartisan_notes_saver} />
					<AppItem app={CommunityApps.anyuxurl_smartisan_notes_export} />
					<AppItem app={CommunityApps.kiiko_smartisan_icon_3d_print} />
				</div>
			</AppLayout.MainContent>
		</AppLayout.Main>
	);
}
