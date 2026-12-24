import { Drawer, SearchBar } from "@sos/ui";
import { For, Show, type JSX } from "solid-js";
import type { City } from "../../../model.ts";
import { PRESET_CITIES } from "../../../preset-cities.ts";
import CitySearchResults from "./CitySearchResults.tsx";
import type { CitySearchState } from "./createCitySearch.ts";
import classes from "./index.module.scss";

interface AddCityPageProps {
	query: string;
	searchState: CitySearchState;
	addedCityIds: ReadonlySet<string>;
	onQueryChange: (value: string) => void;
	onCitySelected: (city: City) => void;
	searchInputRef?: (element: HTMLInputElement) => void;
}

export default function AddCityPage(props: AddCityPageProps): JSX.Element {
	const submitSearch: JSX.EventHandler<HTMLFormElement, SubmitEvent> = (event) => {
		event.preventDefault();
	};

	return (
		<main class={classes.root}>
			<form class={classes.search_bar} onSubmit={submitSearch}>
				<Drawer.Close class={classes.search_bar_cancel_button} aria-label="取消" />
				<SearchBar
					class={classes.search_bar_edit_layout}
					inputProps={{
						ref: props.searchInputRef,
						id: "weather-city-search",
						"aria-label": "搜索城市",
						value: props.query,
						onInput: (event) => props.onQueryChange(event.currentTarget.value),
						placeholder: "输入城市和地区",
						enterkeyhint: "search",
					}}
					clearButtonProps={{ onClick: () => props.onQueryChange("") }}
				/>
			</form>

			<section class={classes.group_search_result} aria-label="城市搜索内容">
				<Show
					when={props.query.trim().length > 0}
					fallback={
						<div class={classes.hot_city_group}>
							<h1 class={classes.hotCitiesTitle}>热门城市</h1>
							<div class={classes.flow_parent}>
								<For each={PRESET_CITIES}>
									{(city) => (
										<button
											type="button"
											class={classes.tv_city_name}
											disabled={props.addedCityIds.has(city.id)}
											onClick={() => props.onCitySelected(city)}
										>
											{city.name}
										</button>
									)}
								</For>
							</div>
						</div>
					}
				>
					<CitySearchResults
						query={props.query}
						state={props.searchState}
						addedCityIds={props.addedCityIds}
						onCitySelected={props.onCitySelected}
					/>
				</Show>
			</section>
		</main>
	);
}
