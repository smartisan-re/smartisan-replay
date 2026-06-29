import { AppLayout } from "@sos/app-app-store/routes/-components/AppLayout";
import AppItem from "@sos/app-app-store/routes/community/-components/AppItem";
import commonClasses from "@sos/app-app-store/routes/icons/route.module.scss";
import { For } from "solid-js";
import classes from "./index.module.scss";

export default function CommunityRoute() {
	return (
		<AppLayout.Main>
			<AppLayout.MainToolbar content="社区项目" />

			<AppLayout.MainContent class={classes.root}>
				<h4 class={commonClasses.tv_category_title}>分类</h4>
				<div class={commonClasses.tv_pager_title_space} />

				<div class={classes.tv_recycler_view}>
					<For each={Array.from({ length: 7 })}>
						{() => (
							<AppItem
								app={{
									icon: "",
									name: "应用",
									brief: "介绍介绍介绍",
								}}
							/>
						)}
					</For>
				</div>
			</AppLayout.MainContent>
		</AppLayout.Main>
	);
}
