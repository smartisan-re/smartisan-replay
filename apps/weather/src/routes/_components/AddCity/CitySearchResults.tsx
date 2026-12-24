import { For, Match, Show, Switch, type JSX } from "solid-js";
import { getCityParentRegion } from "../../../city-display.ts";
import type { City } from "../../../model.ts";
import type { CitySearchState } from "./createCitySearch.ts";
import classes from "./index.module.scss";

interface CitySearchResultsProps {
	query: string;
	state: CitySearchState;
	addedCityIds: ReadonlySet<string>;
	onCitySelected: (city: City) => void;
}

interface HighlightSegment {
	text: string;
	highlighted: boolean;
}

function getHighlightSegments(text: string, query: string): HighlightSegment[] {
	const normalizedQuery = query.trim().toLowerCase();
	if (normalizedQuery.length === 0) return [{ text, highlighted: false }];

	const normalizedText = text.toLowerCase();
	const segments: HighlightSegment[] = [];
	let cursor = 0;
	let matchIndex = normalizedText.indexOf(normalizedQuery);
	while (matchIndex !== -1) {
		if (matchIndex > cursor) {
			segments.push({ text: text.slice(cursor, matchIndex), highlighted: false });
		}
		const matchEnd = matchIndex + normalizedQuery.length;
		segments.push({ text: text.slice(matchIndex, matchEnd), highlighted: true });
		cursor = matchEnd;
		matchIndex = normalizedText.indexOf(normalizedQuery, cursor);
	}
	if (cursor < text.length) {
		segments.push({ text: text.slice(cursor), highlighted: false });
	}
	return segments;
}

function HighlightedText(props: { text: string; query: string }): JSX.Element {
	return (
		<For each={getHighlightSegments(props.text, props.query)}>
			{(segment) => (
				<Show when={segment.highlighted} fallback={segment.text}>
					<mark>{segment.text}</mark>
				</Show>
			)}
		</For>
	);
}

function searchResults(state: CitySearchState): readonly City[] {
	return state.status === "results" ? state.cities : [];
}

export default function CitySearchResults(props: CitySearchResultsProps): JSX.Element {
	return (
		<div class={classes.searchResults}>
			<Switch>
				<Match when={props.state.status === "empty"}>
					<div class={classes.empty_group}>
						<div class={classes.error_info_group} role="alert">
							<p class={classes.error_info_tv1}>无搜索结果</p>
							<p class={classes.error_info_tv2}>请重新输入搜索内容</p>
						</div>
					</div>
				</Match>
				<Match when={props.state.status === "results"}>
					<ul class={classes.rv_content}>
						<For each={searchResults(props.state)}>
							{(city) => {
								const region = getCityParentRegion(city);
								const isAdded = () => props.addedCityIds.has(city.id);
								return (
									<li>
										<button
											type="button"
											class={classes.searchResultItem}
											disabled={isAdded()}
											onClick={() => props.onCitySelected(city)}
										>
											<span class={classes.content}>
												<HighlightedText text={city.name} query={props.query} />
											</span>
											<Show when={region}>
												<span class={classes.textview_pad}>{"\u00a0,\u00a0"}</span>
												<span class={classes.subcontent}>
													<HighlightedText text={region!} query={props.query} />
												</span>
											</Show>
											<Show when={isAdded()}>
												<span class={classes.added_text_view}>（已添加）</span>
											</Show>
										</button>
									</li>
								);
							}}
						</For>
					</ul>
				</Match>
			</Switch>
		</div>
	);
}
