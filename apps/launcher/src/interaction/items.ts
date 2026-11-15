import {
	type LauncherSlots,
	type SlotLocation,
	slotTransitionBatch,
	type SlotTransitionBatch,
} from "./slots";

export interface RemoveSlotResult<T> extends LauncherSlots<T> {
	transitionBatch: SlotTransitionBatch<T>;
}

function itemsAt<T>(collections: LauncherSlots<T>, location: SlotLocation) {
	return location.kind === "dock" ? collections.dock : collections.pages[location.pageIndex];
}

export function itemAt<T>(collections: LauncherSlots<T>, location: SlotLocation): T | undefined {
	return itemsAt(collections, location)?.[location.slotIndex];
}

export function removeSlot<T>(
	collections: LauncherSlots<T>,
	location: SlotLocation,
): RemoveSlotResult<T> {
	const before = {
		pages: collections.pages.map((page) => [...page]),
		dock: [...collections.dock],
	};
	const pages = collections.pages.map((page) => [...page]);
	const dock = [...collections.dock];
	const orderedItems =
		location.kind === "dock"
			? dock.slice(location.slotIndex + 1)
			: (pages[location.pageIndex]
					?.slice(location.slotIndex + 1)
					.filter((item): item is T => item !== undefined) ?? []);
	if (location.kind === "dock") dock.splice(location.slotIndex, 1);
	else if (pages[location.pageIndex]) {
		pages[location.pageIndex]!.splice(location.slotIndex, 1);
		pages[location.pageIndex]!.push(undefined);
	}
	return {
		pages,
		dock,
		transitionBatch: slotTransitionBatch(before, { pages, dock }, orderedItems, "toward-start"),
	};
}
