import { useNavigate, useParams } from "@solidjs/router";
import AppBrief from "@sos/app-app-store/routes/-components/AppBrief";
import AppDetailHeader from "@sos/app-app-store/routes/-components/AppDetailHeader";
import AppImages from "@sos/app-app-store/routes/-components/AppImages";
import { AppLayout } from "@sos/app-app-store/routes/-components/AppLayout";
import NotFound from "@sos/app-app-store/routes/-components/NotFound";
import { Services } from "@sos/app-app-store/services";
import { createResource, Show } from "solid-js";
import classes from "./$appId.module.scss";

export default function AppIdRoute() {
	const params = useParams<{ appId: string }>();
	const navigate = useNavigate();

	const [app] = createResource(
		() => params.appId,
		(raw) => Services.GetCommunityApp.Query({ id: decodeURIComponent(raw) }),
	);

	return (
		<Show when={app()} fallback={app.loading ? null : <NotFound />}>
			{(value) => (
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
						<AppDetailHeader app={value()} class={classes.layout__tv_item_app_detail_header} />
						<Show when={value().images?.length ? value().images : undefined}>
							{(images) => (
								<>
									<AppImages images={images()} class={classes.recycler_view_image} />
									<hr class={classes.fg_app_detail_line_view1} />
								</>
							)}
						</Show>

						<AppBrief class={classes.recycler_view_image} content={value().description} />
					</AppLayout.MainContent>
				</AppLayout.Main>
			)}
		</Show>
	);
}
