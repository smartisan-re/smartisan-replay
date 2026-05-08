import CategorySelect, { type IconCategory } from "@sos/app-app-store/components/CategorySelect";
import ContainerLoader from "@sos/app-app-store/components/ContainerLoader";
import IconDetail from "@sos/app-app-store/components/IconDetail";
import SystemCommonIconListPage from "@sos/app-app-store/components/IconList/SystemCommonIconList";
import SystemIconListPage from "@sos/app-app-store/components/IconList/SystemIconList";
import ThirdPartyIconList from "@sos/app-app-store/components/IconList/ThirdPartyIconList";
import SearchBar from "@sos/app-app-store/components/SearchBar";
import type { Icon } from "@sos/app-app-store/utils/icon-shared";
import clsx from "clsx";
import { createMemo, createSignal, Match, Show, Suspense, Switch } from "solid-js";
import classes from "./index.module.scss";
import resourceClasses from "./resources.module.scss";

export default function App() {
	const [category, setCategory] = createSignal<IconCategory>("system");
	const [selected, setSelected] = createSignal<Icon | null>(null);

	const [searchValue, setSearchValue] = createSignal<string>("");
	const transformedSearchValue = createMemo(() => {
		const trimmedValue = searchValue().trim();
		return trimmedValue ? trimmedValue : undefined;
	});

	return (
		<div class={clsx(resourceClasses.cl_main, classes.root)}>
			<div class={resourceClasses.recycler_view_nav}>
				<div class={resourceClasses.search_bar}>
					<SearchBar value={searchValue()} onValueChange={setSearchValue} />
				</div>
				<CategorySelect value={category()} onCategoryChange={setCategory} />
			</div>
			<div class={clsx(resourceClasses.fl_container, classes.iconListPanel)}>
				<div class={resourceClasses.toolbar}>Smartisan 图标</div>

				<div class={classes.iconListPanelContent}>
					<Suspense fallback={<ContainerLoader />}>
						<Switch>
							<Match when={transformedSearchValue() === undefined && category() === "system"}>
								<SystemIconListPage onIconClick={(icon) => setSelected(icon)} />
							</Match>
							<Match when={transformedSearchValue() === undefined && category() === "systemCommon"}>
								<SystemCommonIconListPage />
							</Match>
							<Match when={transformedSearchValue() !== undefined || category() === "thirdParty"}>
								<ThirdPartyIconList
									onIconClick={(icon) => setSelected(icon)}
									keyword={transformedSearchValue()}
								/>
							</Match>
						</Switch>
					</Suspense>
				</div>
			</div>

			<Show when={selected()}>
				{(icon) => (
					<>
						<div class={clsx(classes.iconDetailBackdrop)} onClick={() => setSelected(null)}></div>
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
