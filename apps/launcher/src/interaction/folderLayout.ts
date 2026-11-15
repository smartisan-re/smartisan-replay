import {
	createPageSlots,
	createPagedSlots,
	pageItemCount,
	type PageLocation,
	type PageSlot,
} from "./slots";

export type FolderLayout<T> = PageSlot<T>[][];
export type FolderLayouts<T> = ReadonlyMap<string, FolderLayout<T>>;

export function createFolderLayout<T>(items: readonly T[], capacity: number): FolderLayout<T> {
	return createPagedSlots(items, capacity);
}

export function cloneFolderLayout<T>(pages: readonly (readonly PageSlot<T>[])[]): FolderLayout<T> {
	return pages.map((page) => [...page]);
}

export function ensureFolderTrailingPage<T>(
	pages: readonly (readonly PageSlot<T>[])[],
	capacity: number,
	draggedLocation: PageLocation,
): FolderLayout<T> {
	const next = cloneFolderLayout(pages);
	const lastPageIndex = next.length - 1;
	const lastPage = next[lastPageIndex];
	const lastPageItemCount = pageItemCount(lastPage);
	const draggingOnlyLastItem =
		draggedLocation.pageIndex === lastPageIndex &&
		lastPageItemCount === 1 &&
		lastPage?.[draggedLocation.slotIndex] !== undefined;
	if (lastPageItemCount > 0 && !draggingOnlyLastItem) {
		next.push(createPageSlots([], capacity));
	}
	return next;
}

export function trimFolderTrailingPages<T>(
	pages: readonly (readonly PageSlot<T>[])[],
): FolderLayout<T> {
	const next = cloneFolderLayout(pages);
	while (next.length > 1 && pageItemCount(next.at(-1)) === 0) next.pop();
	return next;
}

export function folderPageItems<T>(pages: readonly (readonly PageSlot<T>[])[], pageIndex: number) {
	return (pages[pageIndex] ?? []).filter((item): item is T => item !== undefined);
}

export function readFolderLayout<T>(
	layouts: FolderLayouts<T>,
	folderId: string,
	initialItems: readonly T[],
	capacity: number,
) {
	const stored = layouts.get(folderId);
	return stored ? cloneFolderLayout(stored) : createFolderLayout(initialItems, capacity);
}

export function commitFolderLayout<T>(
	layouts: FolderLayouts<T>,
	folderId: string,
	pages: readonly (readonly PageSlot<T>[])[],
): FolderLayouts<T> {
	const next = new Map(layouts);
	next.set(folderId, cloneFolderLayout(pages));
	return next;
}
