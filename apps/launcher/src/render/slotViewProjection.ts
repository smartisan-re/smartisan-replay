import type { PageSlot, SlotLocation, SlotTransitionBatch } from "../interaction/slots";
import type { CellView } from "./cellView";

/** Views follow the committed item topology; they never run a second reorder. */
export function indexCellViews(
	pages: readonly (readonly PageSlot<CellView>[])[],
	dock: readonly CellView[] = [],
) {
	const views = new Map<string, CellView>();
	for (const page of pages) {
		for (const view of page) {
			if (view) views.set(view.item.id, view);
		}
	}
	for (const view of dock) views.set(view.item.id, view);
	return views;
}

export function projectCellViewPages<Item extends { readonly id: string }>(
	pages: readonly (readonly PageSlot<Item>[])[],
	views: ReadonlyMap<string, CellView>,
): PageSlot<CellView>[][] {
	return pages.map((page) => page.map((item) => (item ? views.get(item.id)! : undefined)));
}

export function projectCellViewDock<Item extends { readonly id: string }>(
	dock: readonly Item[],
	views: ReadonlyMap<string, CellView>,
): CellView[] {
	return dock.map((item) => views.get(item.id)!);
}

export function projectCellViewTransitions<
	Item extends { readonly id: string },
	Location extends SlotLocation,
>(
	batch: Readonly<SlotTransitionBatch<Item, Location>>,
	views: ReadonlyMap<string, CellView>,
): SlotTransitionBatch<CellView, Location> {
	return {
		direction: batch.direction,
		transitions: batch.transitions.map(({ item, from, to }) => ({
			item: views.get(item.id)!,
			from,
			to,
		})),
	};
}
