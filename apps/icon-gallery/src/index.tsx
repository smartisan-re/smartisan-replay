import clsx from "clsx";
import { createSignal, For, Match, Show, Suspense, Switch } from "solid-js";
import CategorySelect, { type IconCategory } from "@/components/CategorySelect";
import ContainerLoader from "@/components/ContainerLoader";
import SystemCommonIconListPage from "@/components/IconList/SystemCommonIconList";
import SystemIconListPage from "@/components/IconList/SystemIconList";
import ThirdPartyIconList from "@/components/IconList/ThirdPartyIconList";
import SearchBar from "@/components/SearchBar";
import type { DisplayItem } from "@/utils/icon-shared";
import classes from "./index.module.scss";
import resourceClasses from "./resources.module.scss";

export default function App() {
	const [category, setCategory] = createSignal<IconCategory>("system");
	const [selected, setSelected] = createSignal<DisplayItem | null>(null);

	return (
		<div class={clsx(resourceClasses.cl_main, classes.root)}>
			<div class={resourceClasses.recycler_view_nav}>
				<div class={resourceClasses.search_bar}>
					<SearchBar />
				</div>
				<CategorySelect value={category()} onCategoryChange={setCategory} />
			</div>
			<div class={clsx(resourceClasses.fl_container, classes.iconListPanel)}>
				<div class={resourceClasses.toolbar}>Smartisan 图标</div>

				<div class={classes.iconListPanelContent}>
					<Suspense fallback={<ContainerLoader />}>
						<Switch>
							<Match when={category() === "system"}>
								<SystemIconListPage />
							</Match>
							<Match when={category() === "systemCommon"}>
								<SystemCommonIconListPage />
							</Match>
							<Match when={category() === "thirdParty"}>
								<ThirdPartyIconList />
							</Match>
						</Switch>
					</Suspense>
				</div>
			</div>

			<Show when={selected()}>
				{(item) => (
					<div
						class={classes.detail_overlay}
						onClick={(e) => {
							if (e.currentTarget === e.target) setSelected(null);
						}}
					>
						<div class={classes.detail_panel}>
							<header class={classes.detail_header}>
								<h3>{item().title}</h3>
								<button type="button" onClick={() => setSelected(null)}>
									×
								</button>
							</header>
							<div class={classes.detail_grid}>
								<For each={item().versions}>
									{(v) => (
										<figure class={classes.detail_item}>
											<img src={v.src} alt={v.label} loading="lazy" />
											<figcaption title={v.label}>{v.label}</figcaption>
										</figure>
									)}
								</For>
							</div>
						</div>
					</div>
				)}
			</Show>
		</div>
	);
}
