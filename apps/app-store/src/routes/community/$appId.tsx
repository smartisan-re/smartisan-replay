import { useCanGoBack, useNavigate, useParams } from "@sos/app-app-store/router.api.ts";
import AppBrief from "@sos/app-app-store/routes/-components/AppBrief";
import AppDetailHeader from "@sos/app-app-store/routes/-components/AppDetailHeader";
import AppImages from "@sos/app-app-store/routes/-components/AppImages";
import { AppLayout } from "@sos/app-app-store/routes/-components/AppLayout";
import NotFound from "@sos/app-app-store/routes/-components/NotFound";
import { Services } from "@sos/app-app-store/services";
import { defineRoute } from "@sos/router";
import { createResource, Show } from "solid-js";
import classes from "./$appId.module.scss";

export const route = defineRoute({ path: "/:appId", to: "/community/:appId" });

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		communityApp: typeof route;
	}
}

export default function AppIdRoute() {
	const params = useParams("/community/:appId");
	const navigate = useNavigate();
	const canGoBack = useCanGoBack();

	const [app] = createResource(
		() => params.appId,
		(raw) => Services.GetCommunityApp.Query({ id: decodeURIComponent(raw) }),
	);

	function backFromAppDetail() {
		if (canGoBack()) {
			navigate(-1);
			return;
		}
		navigate({ to: "/community" }, { replace: true });
	}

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
								onClick={backFromAppDetail}
							/>
						}
					/>
					<AppLayout.MainContent>
						<AppDetailHeader app={value()} class={classes.layout__tv_item_app_detail_header} />
						<Show when={value().images}>
							{(images) => (
								<>
									<AppImages images={images()} class={classes.recycler_view_image} />
									<hr class={classes.fg_app_detail_line_view1} />
								</>
							)}
						</Show>

						<Show when={value().description}>
							{(description) => (
								<AppBrief class={classes.recycler_view_image} content={description()} />
							)}
						</Show>
					</AppLayout.MainContent>
				</AppLayout.Main>
			)}
		</Show>
	);
}
