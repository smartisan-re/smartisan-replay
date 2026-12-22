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
				<a
					href="https://github.com/smartisan-re/smartisan-replay/discussions/categories/社区项目投稿"
					target="_blank"
					rel="noopener noreferrer"
					class={classes.notice}
				>
					你也在做类似的事情吗？无论是复刻还是归档，都欢迎点击这里投稿，我会为你的项目留下位置。
				</a>

				<h4 class={commonClasses.tv_category_title}>复刻</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.smartisan_replay} />
					<AppItem app={CommunityApps.people11_smartisanos_app_port} />
					<AppItem app={CommunityApps.nt_cubic_smartisan_revival} />
					<AppItem app={CommunityApps.sangluocn_onestep4} />
					<AppItem app={CommunityApps.mangi11_smartisan_music} />
					<AppItem app={CommunityApps.mangi11_smartisan_clock} />
					<AppItem app={CommunityApps.mangi11_smartisan_weather} />
					<AppItem app={CommunityApps.rianlu_smartisan_launcher} />
					<AppItem app={CommunityApps.rianlu_handshaker} />
					<AppItem app={CommunityApps.luospp_music_player} />
				</div>

				<h4 class={commonClasses.tv_category_title}>主题</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.smartisan_replay_ios_jailbreak} />
					<AppItem app={CommunityApps.com_tooyoung_smartisanwallpaper} />
					<AppItem app={CommunityApps.sunbelife_snowboard_iconpack} />
					<AppItem app={CommunityApps.kujicheng_smartisan_theme_huawei} />
				</div>

				<h4 class={commonClasses.tv_category_title}>玩机</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.cashewteam_tnt_anywhere} />
					<AppItem app={CommunityApps.yunquk_tnt_go_toolbox} />
				</div>

				<h4 class={commonClasses.tv_category_title}>其他</h4>
				<div class={commonClasses.tv_pager_title_space} />
				<div class={classes.tv_recycler_view}>
					<AppItem app={CommunityApps.vechk_poker_search} />
					<AppItem app={CommunityApps.kiiko_smartisan_icon_3d_print} />
					<AppItem app={CommunityApps.reed_soul_smartisan_notes_saver} />
					<AppItem app={CommunityApps.anyuxurl_smartisan_notes_export} />
				</div>
			</AppLayout.MainContent>
		</AppLayout.Main>
	);
}
