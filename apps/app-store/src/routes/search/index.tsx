import { useNavigate, useSearchParams } from "@sos/app-app-store/router.api.ts";
import IconItem from "@sos/app-app-store/routes/-components/IconItem";
import { Services } from "@sos/app-app-store/services";
import { defineRoute, type RouteSearch } from "@sos/router";
import { createMemo, createResource, For, Show, Suspense, SuspenseList } from "solid-js";
import { AppLayout } from "../-components/AppLayout";
import ContainerLoader from "../-components/ContainerLoader";
import type { route as rootRoute } from "../__root";
import iconsRouteClasses from "../icons/route.module.scss";

export const route = defineRoute("/search").withTypes<{
	search: RouteSearch<typeof rootRoute> & { query?: string };
}>();

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		search: typeof route;
	}
}

export default function SearchRoute() {
	const [searchParams] = useSearchParams("/search");
	const navigate = useNavigate();

	const keyword = createMemo(() => searchParams.query?.trim().toLowerCase() ?? "");

	const [systemIcons] = createResource(() => Services.GetSystemIcons.Query(), {
		initialValue: [],
	});
	const [thirdPartyIcons] = createResource(() => Services.GetThirdPartyIcons.Query(), {
		initialValue: [],
	});

	const systemResults = createMemo(() => {
		const keywordValue = keyword();
		if (!keywordValue) return [];
		return systemIcons().filter((icon) => icon.name.toLowerCase().includes(keywordValue));
	});

	const thirdPartyResults = createMemo(() => {
		const keywordValue = keyword();
		if (!keywordValue) return [];
		return thirdPartyIcons().filter((icon) => icon.name.toLowerCase().includes(keywordValue));
	});

	const allLoaded = createMemo(() => !systemIcons.loading && !thirdPartyIcons.loading);
	const totalCount = createMemo(() => systemResults().length + thirdPartyResults().length);

	return (
		<AppLayout.Main>
			<AppLayout.MainToolbar content="搜索" />
			<AppLayout.MainContent>
				<Show when={keyword()} fallback={<div style={{ padding: "24px" }}>请输入搜索词</div>}>
					<div class={iconsRouteClasses.container}>
						<SuspenseList revealOrder="forwards" tail="collapsed">
							<Suspense fallback={<ContainerLoader />}>
								<Show when={systemResults().length > 0}>
									<h4 class={iconsRouteClasses.tv_category_title}>系统图标</h4>
									<div class={iconsRouteClasses.tv_pager_title_space} />
									<div class={iconsRouteClasses.iconListGroup}>
										<For each={systemResults()}>
											{(icon) => (
												<IconItem
													icon={icon}
													onClick={() =>
														navigate(
															{
																to: "/search",
																search: { ...searchParams, category: "system", iconId: icon.name },
															},
															{ scroll: false },
														)
													}
												/>
											)}
										</For>
									</div>
								</Show>
							</Suspense>
							<Suspense fallback={<ContainerLoader />}>
								<Show when={thirdPartyResults().length > 0}>
									<h4 class={iconsRouteClasses.tv_category_title}>三方软件图标</h4>
									<div class={iconsRouteClasses.tv_pager_title_space} />
									<div class={iconsRouteClasses.iconListGroup}>
										<For each={thirdPartyResults()}>
											{(icon) => (
												<IconItem
													icon={icon}
													onClick={() =>
														navigate(
															{
																to: "/search",
																search: {
																	...searchParams,
																	category: "thirdParty",
																	iconId: icon.name,
																},
															},
															{ scroll: false },
														)
													}
												/>
											)}
										</For>
									</div>
								</Show>
							</Suspense>
						</SuspenseList>
						<Show when={allLoaded() && totalCount() === 0}>
							<div style={{ padding: "24px" }}>没有匹配的图标</div>
						</Show>
					</div>
				</Show>
			</AppLayout.MainContent>
		</AppLayout.Main>
	);
}
