import { useNavigate } from "@solidjs/router";
import AppBrief from "@sos/app-app-store/routes/-components/AppBrief";
import AppDetailHeader from "@sos/app-app-store/routes/-components/AppDetailHeader";
import AppImages from "@sos/app-app-store/routes/-components/AppImages";
import { AppLayout } from "@sos/app-app-store/routes/-components/AppLayout";
import classes from "./$appId.module.scss";

export default function AppIdRoute() {
	const navigate = useNavigate();

	return (
		<AppLayout.Main>
			<AppLayout.MainToolbar
				content="应用"
				startSection={
					<button
						type="button"
						aria-label="返回"
						class={classes.toolbar_back}
						onClick={() => navigate("/community")}
					/>
				}
			/>
			<AppLayout.MainContent>
				<AppDetailHeader
					app={{
						url: "https://github.com",
						name: "App",
						icon: "",
						author: "Author",
						authorUrl: "https://github.com",
					}}
					class={classes.layout__tv_item_app_detail_header}
				/>
				<AppImages class={classes.recycler_view_image} />

				<hr class={classes.fg_app_detail_line_view1} />

				<AppBrief
					class={classes.recycler_view_image}
					content={
						<>
							项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍。项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍。项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍。项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍。项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍。项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍。项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍。项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍。项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍项目介绍。
						</>
					}
				/>
			</AppLayout.MainContent>
		</AppLayout.Main>
	);
}
