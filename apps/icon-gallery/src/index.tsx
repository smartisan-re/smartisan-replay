import clsx from "clsx";
import { createResource, createSignal, For, Show, Suspense } from "solid-js";
import CategorySelect, { type IconCategory } from "@/components/CategorySelect";
import SearchBar from "@/components/SearchBar";
import type { DisplayItem } from "@/utils/icon-shared";
import classes from "./index.module.scss";
import resourceClasses from "./resources.module.scss";

async function loadCategoryItems(category: IconCategory): Promise<DisplayItem[]> {
	switch (category) {
		case "system": {
			const m = await import("@/utils/icon-system");
			return m.getSystemIconItems();
		}
		case "thirdParty": {
			const m = await import("@/utils/icon-third-party");
			return m.getThirdPartyIconItems();
		}
		case "systemCommon": {
			const m = await import("@/utils/icon-system-common");
			return m.getSystemCommonIconItems();
		}
	}
}

export default function App() {
	const [category, setCategory] = createSignal<IconCategory>("system");
	const [selected, setSelected] = createSignal<DisplayItem | null>(null);

	const [items] = createResource(category, async (cat) => {
		setSelected(null);
		return await loadCategoryItems(cat);
	});

	return (
		<div class={clsx(resourceClasses.cl_main, classes.root)}>
			<div class={resourceClasses.recycler_view_nav}>
				<div class={resourceClasses.search_bar}>
					<SearchBar />
				</div>
				<CategorySelect value={category()} onCategoryChange={setCategory} />
			</div>
			<div class={clsx(resourceClasses.fl_container)}>
				<div class={resourceClasses.toolbar}>全部推荐</div>

				<div class={classes.gallery}>
					<Suspense fallback={<div class={classes.loading}>加载中…</div>}>
						<For each={items() ?? []}>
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
