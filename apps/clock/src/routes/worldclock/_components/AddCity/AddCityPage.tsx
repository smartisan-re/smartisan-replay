import { AlphabetIndex, SearchBar, Sheet } from "@sos/ui";
import { createEffect, createSignal, For, on, Show } from "solid-js";
import type { WorldClockCity } from "../../../../utils/world-clock-cities";
import { CITY_SECTIONS, MAX_WORLD_CLOCKS } from "../../_utils/cities";
import classes from "./index.module.scss";

interface AddCityPageProps {
	query: string;
	onQueryChange: (query: string) => void;
	results: readonly WorldClockCity[];
	addedCityIds: ReadonlySet<string>;
	limitReached: boolean;
	onCitySelected: (city: WorldClockCity) => void;
}

export default function AddCityPage(props: AddCityPageProps) {
	const letters = CITY_SECTIONS.map((section) => section.letter);
	const [searchFocused, setSearchFocused] = createSignal(false);
	const searching = () => props.query.trim().length > 0;
	let input!: HTMLInputElement;
	let scroller!: HTMLDivElement;
	const sections = new Map<string, HTMLElement>();
	const item = (city: WorldClockCity) => (
		<li>
			<button
				type="button"
				class={classes.cityItem}
				data-added={props.addedCityIds.has(city.id) ? "" : undefined}
				disabled={props.addedCityIds.has(city.id) || props.limitReached}
				onClick={() => props.onCitySelected(city)}
			>
				<span class={classes.cityName}>
					{city.name}
					<Show when={city.country}>，{city.country}</Show>
				</span>
				<Show when={props.addedCityIds.has(city.id)}>
					<span class={classes.addedText}>（已添加）</span>
				</Show>
			</button>
		</li>
	);
	createEffect(
		on(
			() => props.query,
			() => {
				scroller.scrollTop = 0;
			},
		),
	);
	function jumpToLetter(letter: string) {
		const section = sections.get(letter)!;
		scroller.scrollTop +=
			section.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
	}
	return (
		<main class={classes.root}>
			<form
				class={classes.searchBar}
				onSubmit={(event) => {
					event.preventDefault();
					input.blur();
				}}
			>
				<SearchBar
					class={classes.searchField}
					inputProps={{
						ref: (element) => (input = element),
						"aria-label": "搜索城市或国家",
						placeholder: "搜索城市",
						value: props.query,
						onInput: (event) => props.onQueryChange(event.currentTarget.value),
						onFocus: () => setSearchFocused(true),
						onBlur: () => setSearchFocused(false),
						enterkeyhint: "search",
					}}
					clearButtonProps={{ onClick: () => props.onQueryChange("") }}
				/>
				<Sheet.Close class={classes.cancelButton} aria-label="取消" />
			</form>
			<div class={classes.listArea}>
				<div class={classes.cityList} ref={scroller}>
					<Show
						when={searching()}
						fallback={
							<For each={CITY_SECTIONS}>
								{(section) => (
									<section
										ref={(element) => sections.set(section.letter, element)}
										aria-label={section.letter}
									>
										<h2 class={classes.sectionHeader}>{section.letter}</h2>
										<ul class={classes.items}>
											<For each={section.cities}>{item}</For>
										</ul>
									</section>
								)}
							</For>
						}
					>
						<Show
							when={props.results.length > 0}
							fallback={
								<p class={classes.emptyMessage} role="status">
									无搜索结果
								</p>
							}
						>
							<ul class={classes.items}>
								<For each={props.results}>{item}</For>
							</ul>
						</Show>
					</Show>
				</div>
				<Show when={!searching() && !searchFocused()}>
					<AlphabetIndex
						class={classes.alphabetIndex}
						aria-label="按首字母跳转城市"
						letters={letters}
						onLetterSelected={jumpToLetter}
					/>
				</Show>
				<Show when={props.limitReached}>
					<p class={classes.limitMessage} role="status">
						最多添加 {MAX_WORLD_CLOCKS} 个城市
					</p>
				</Show>
			</div>
		</main>
	);
}
