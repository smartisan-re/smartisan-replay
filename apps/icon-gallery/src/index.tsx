import clsx from "clsx";
import { createSignal, Match, Show, Suspense, Switch } from "solid-js";
import CategorySelect, { type IconCategory } from "@/components/CategorySelect";
import ContainerLoader from "@/components/ContainerLoader";
import IconDetail from "@/components/IconDetail";
import SystemCommonIconListPage from "@/components/IconList/SystemCommonIconList";
import SystemIconListPage from "@/components/IconList/SystemIconList";
import ThirdPartyIconList from "@/components/IconList/ThirdPartyIconList";
import SearchBar from "@/components/SearchBar";
import type { Icon } from "@/utils/icon-shared";
import classes from "./index.module.scss";
import resourceClasses from "./resources.module.scss";

export default function App() {
	const [category, setCategory] = createSignal<IconCategory>("system");
	const [selected, setSelected] = createSignal<Icon | null>(null);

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
								<SystemIconListPage onIconClick={(icon) => setSelected(icon)} />
							</Match>
							<Match when={category() === "systemCommon"}>
								<SystemCommonIconListPage />
							</Match>
							<Match when={category() === "thirdParty"}>
								<ThirdPartyIconList onIconClick={(icon) => setSelected(icon)} />
							</Match>
						</Switch>
					</Suspense>
				</div>
			</div>

			<Show when={selected()}>
				{(icon) => (
					<>
						<div class={clsx(classes.iconDetailBackdrop)}></div>
						<div class={clsx(classes.iconDetailPanel)}>
							<IconDetail
								icon={icon()}
								onClose={() => setSelected(null)}
								class={classes.iconDetailPanelContent}
							/>
						</div>
					</>
				)}
			</Show>
		</div>
	);
}
