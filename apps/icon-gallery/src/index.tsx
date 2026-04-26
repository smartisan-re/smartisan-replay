import clsx from "clsx";
import { createMemo, createSignal, For, Show } from "solid-js";
import CategorySelect, { type IconCategory } from "@/components/CategorySelect";
import SearchBar from "@/components/SearchBar";
import {
	type DisplayItem,
	getSystemCommonIconItems,
	getSystemIconItems,
	getThirdPartyIconItems,
} from "@/utils/icon";
import classes from "./index.module.scss";
import resourceClasses from "./resources.module.scss";

export default function App() {
	const [category, setCategory] = createSignal<IconCategory>("system");
	const [selected, setSelected] = createSignal<DisplayItem | null>(null);

	const items = createMemo<DisplayItem[]>(() => {
		// reset detail panel when category changes
		setSelected(null);
		switch (category()) {
			case "system":
				return getSystemIconItems();
			case "thirdParty":
				return getThirdPartyIconItems();
			case "systemCommon":
				return getSystemCommonIconItems();
		}
	});

	return (
		<div class={clsx(resourceClasses.tablet_columns_layout, classes.root)}>
			<div class={resourceClasses.first_column}>
				<div class={resourceClasses.search_bar}>
					<SearchBar />
				</div>
				<CategorySelect value={category()} onCategoryChange={setCategory} />
			</div>
			<div class={clsx(resourceClasses.third_column, classes.gallery)}>
				<For each={items()}>
					{(item) => (
						<button type="button" class={classes.item} onClick={() => setSelected(item)}>
							<img
								class={classes.icon}
								src={item.src}
								alt={item.name}
								title={item.title}
								loading="lazy"
							/>
							<h2 class={classes.name}>{item.name}</h2>
						</button>
					)}
				</For>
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
