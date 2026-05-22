import { useNavigate, useSearchParams } from "@solidjs/router";
import IconItem from "@sos/app-app-store/routes/-components/IconItem";
import { Services } from "@sos/app-app-store/services";
import clsx from "clsx";
import { createMemo, createResource, For, Show, Suspense, SuspenseList } from "solid-js";
import ContainerLoader from "../-components/ContainerLoader";
import resourceClasses from "../../resources.module.scss";
import iconsRouteClasses from "../icons/route.module.scss";

export default function SearchRoute() {
	const [searchParams] = useSearchParams<{ query?: string }>();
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
		<div class={clsx(resourceClasses.fl_container, iconsRouteClasses.panel)}>
			<div class={resourceClasses.toolbar}>搜索</div>
			<div class={iconsRouteClasses.panelContent}>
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
													onClick={() => navigate(`/icons/system/${encodeURIComponent(icon.name)}`)}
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
														navigate(`/icons/third-party/${encodeURIComponent(icon.name)}`)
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
			</div>
		</div>
	);
}
