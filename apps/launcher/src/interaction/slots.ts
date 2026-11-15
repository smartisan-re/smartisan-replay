export type SlotLocation =
	| { kind: "page"; pageIndex: number; slotIndex: number }
	| { kind: "dock"; slotIndex: number };

export type PageLocation = Extract<SlotLocation, { kind: "page" }>;

export type PageSlot<T> = T | undefined;

export interface LauncherSlots<T> {
	pages: PageSlot<T>[][];
	dock: T[];
}

export type SlotTransitionDirection = "toward-start" | "toward-end" | "direct";

export interface SlotTransition<T, Location extends SlotLocation = SlotLocation> {
	item: T;
	from: Location;
	to: Location;
}

export interface SlotTransitionBatch<T, Location extends SlotLocation = SlotLocation> {
	direction: SlotTransitionDirection;
	transitions: SlotTransition<T, Location>[];
}

export interface MoveResult<T> extends LauncherSlots<T> {
	location: SlotLocation;
	transitionBatch: SlotTransitionBatch<T>;
}

export interface MovePageResult<T> {
	pages: PageSlot<T>[][];
	location: PageLocation;
	transitionBatch: SlotTransitionBatch<T, PageLocation>;
}

export function createPageSlots<T>(items: readonly T[], capacity: number): PageSlot<T>[] {
	return Array.from({ length: capacity }, (_, index) => items[index]);
}

export function createPagedSlots<T>(items: readonly T[], capacity: number): PageSlot<T>[][] {
	const pageCount = Math.max(1, Math.ceil(items.length / capacity));
	return Array.from({ length: pageCount }, (_, pageIndex) =>
		createPageSlots(items.slice(pageIndex * capacity, (pageIndex + 1) * capacity), capacity),
	);
}

export function flattenPageSlots<T>(pages: readonly (readonly PageSlot<T>[])[]) {
	return pages.flatMap((page) => page.filter((item): item is T => item !== undefined));
}

export function pageItemCount<T>(page: readonly PageSlot<T>[] | undefined) {
	return page?.reduce((count, item) => count + (item === undefined ? 0 : 1), 0) ?? 0;
}

export function firstEmptyPageSlot<T>(page: readonly PageSlot<T>[] | undefined) {
	const count = pageItemCount(page);
	return page && count < page.length ? count : undefined;
}

export function pageDropLocation<T>(
	pages: readonly (readonly PageSlot<T>[])[],
	pageIndex: number,
	requestedSlotIndex: number,
	movingFrom: PageLocation | undefined,
	pageCapacity: number,
): PageLocation {
	const count = pageItemCount(pages[pageIndex]);
	const movingWithinPage = movingFrom?.pageIndex === pageIndex;
	const lastInsertSlot = movingWithinPage
		? Math.max(0, count - 1)
		: Math.min(count, pageCapacity - 1);
	return {
		kind: "page",
		pageIndex,
		slotIndex: Math.min(requestedSlotIndex, lastInsertSlot),
	};
}

export function sameSlot(first: SlotLocation, second: SlotLocation) {
	return (
		first.kind === second.kind &&
		first.slotIndex === second.slotIndex &&
		(first.kind === "dock" || (second.kind === "page" && first.pageIndex === second.pageIndex))
	);
}

function fixedPages<T>(pages: readonly PageSlot<T>[][], capacity: number) {
	return pages.map((page) =>
		createPageSlots(
			page.filter((item): item is T => item !== undefined),
			capacity,
		),
	);
}

function denseItems<T>(page: readonly PageSlot<T>[]) {
	return page.filter((item): item is T => item !== undefined);
}

function occupiedItems<T>(collections: LauncherSlots<T>) {
	return [...flattenPageSlots(collections.pages), ...collections.dock];
}

function assertUniqueItems<T>(collections: LauncherSlots<T>) {
	const items = occupiedItems(collections);
	if (new Set(items).size !== items.length) {
		throw new Error("Launcher slot items must have unique identities");
	}
}

function slotEntries<T>(collections: LauncherSlots<T>) {
	const entries = new Map<T, SlotLocation>();
	collections.pages.forEach((page, pageIndex) => {
		page.forEach((item, slotIndex) => {
			if (item !== undefined) entries.set(item, { kind: "page", pageIndex, slotIndex });
		});
	});
	collections.dock.forEach((item, slotIndex) => {
		entries.set(item, { kind: "dock", slotIndex });
	});
	return entries;
}

function uniqueOrder<T>(items: readonly T[]) {
	return [...new Set(items)];
}

export function slotTransitionBatch<T>(
	before: LauncherSlots<T>,
	after: LauncherSlots<T>,
	orderedItems: readonly T[],
	direction: SlotTransitionDirection,
): SlotTransitionBatch<T> {
	assertUniqueItems(before);
	assertUniqueItems(after);
	const beforeEntries = slotEntries(before);
	const afterEntries = slotEntries(after);
	const transitions = uniqueOrder(orderedItems).flatMap((item): SlotTransition<T>[] => {
		const from = beforeEntries.get(item);
		const to = afterEntries.get(item);
		return from && to && !sameSlot(from, to) ? [{ item, from, to }] : [];
	});
	return { direction, transitions };
}

function emptyTransitionBatch<
	T,
	Location extends SlotLocation = SlotLocation,
>(): SlotTransitionBatch<T, Location> {
	return { direction: "direct", transitions: [] };
}

function pageTransitionBatch<T>(
	before: PageSlot<T>[][],
	after: PageSlot<T>[][],
	orderedItems: readonly T[],
	direction: SlotTransitionDirection,
): SlotTransitionBatch<T, PageLocation> {
	const batch = slotTransitionBatch(
		{ pages: before, dock: [] },
		{ pages: after, dock: [] },
		orderedItems,
		direction,
	);
	return {
		direction: batch.direction,
		transitions: batch.transitions.flatMap((transition): SlotTransition<T, PageLocation>[] =>
			transition.from.kind === "page" && transition.to.kind === "page"
				? [{ item: transition.item, from: transition.from, to: transition.to }]
				: [],
		),
	};
}

function pageLocationOf<T>(pages: PageSlot<T>[][], item: T): PageLocation | undefined {
	for (let pageIndex = 0; pageIndex < pages.length; pageIndex++) {
		const slotIndex = pages[pageIndex]?.indexOf(item) ?? -1;
		if (slotIndex >= 0) return { kind: "page", pageIndex, slotIndex };
	}
	return undefined;
}

export function movePageSlot<T>(
	pageSlots: readonly PageSlot<T>[][],
	from: PageLocation,
	to: PageLocation,
	pageCapacity: number,
): MovePageResult<T> {
	const pages = fixedPages(pageSlots, pageCapacity);
	assertUniqueItems({ pages, dock: [] });
	if (sameSlot(from, to)) {
		return { pages, location: to, transitionBatch: emptyTransitionBatch() };
	}

	const source = pages[from.pageIndex];
	const target = pages[to.pageIndex];
	if (!source || !target) {
		return { pages, location: from, transitionBatch: emptyTransitionBatch() };
	}
	const before = pages.map((page) => [...page]);

	if (from.pageIndex === to.pageIndex) {
		const items = denseItems(source);
		const [item] = items.splice(from.slotIndex, 1);
		if (item === undefined) {
			return { pages, location: from, transitionBatch: emptyTransitionBatch() };
		}
		const slotIndex = Math.min(to.slotIndex, items.length);
		const direction = slotIndex > from.slotIndex ? "toward-start" : "toward-end";
		const displaced =
			direction === "toward-start"
				? denseItems(source).slice(from.slotIndex + 1, slotIndex + 1)
				: denseItems(source).slice(slotIndex, from.slotIndex).reverse();
		items.splice(slotIndex, 0, item);
		pages[from.pageIndex] = createPageSlots(items, pageCapacity);
		return {
			pages,
			location: { kind: "page", pageIndex: to.pageIndex, slotIndex },
			transitionBatch: pageTransitionBatch(before, pages, [...displaced, item], direction),
		};
	}

	const sourceItems = denseItems(source);
	const targetItems = denseItems(target);
	if (targetItems.length < pageCapacity) {
		const [item] = sourceItems.splice(from.slotIndex, 1);
		if (item === undefined) {
			return { pages, location: from, transitionBatch: emptyTransitionBatch() };
		}
		const slotIndex = Math.min(to.slotIndex, targetItems.length);
		const direction = to.pageIndex > from.pageIndex ? "toward-start" : "toward-end";
		const sourceDisplaced = denseItems(source).slice(from.slotIndex + 1);
		const targetDisplaced = targetItems.slice(slotIndex);
		targetItems.splice(slotIndex, 0, item);
		pages[from.pageIndex] = createPageSlots(sourceItems, pageCapacity);
		pages[to.pageIndex] = createPageSlots(targetItems, pageCapacity);
		return {
			pages,
			location: { kind: "page", pageIndex: to.pageIndex, slotIndex },
			transitionBatch: pageTransitionBatch(
				before,
				pages,
				[...sourceDisplaced, ...targetDisplaced, item],
				direction,
			),
		};
	}

	const flatBefore = before.flat();
	const fromIndex = from.pageIndex * pageCapacity + from.slotIndex;
	const slotIndex = Math.min(to.slotIndex, pageItemCount(target), pageCapacity - 1);
	const toIndex = to.pageIndex * pageCapacity + slotIndex;
	const item = flatBefore[fromIndex];
	if (item === undefined) {
		return { pages, location: from, transitionBatch: emptyTransitionBatch() };
	}
	const direction = toIndex > fromIndex ? "toward-start" : "toward-end";
	const displaced =
		direction === "toward-start"
			? flatBefore.slice(fromIndex + 1, toIndex + 1)
			: flatBefore.slice(toIndex, fromIndex).reverse();
	const flatAfter = [...flatBefore];
	flatAfter.splice(fromIndex, 1);
	flatAfter.splice(toIndex, 0, item);
	const regrouped = Array.from({ length: pages.length }, (_, pageIndex) =>
		flatAfter.slice(pageIndex * pageCapacity, (pageIndex + 1) * pageCapacity),
	);
	const after = fixedPages(regrouped, pageCapacity);
	const location = pageLocationOf(after, item) ?? from;
	return {
		pages: after,
		location,
		transitionBatch: pageTransitionBatch(
			before,
			after,
			[...displaced.filter((entry): entry is T => entry !== undefined), item],
			direction,
		),
	};
}

export function moveSlot<T>(
	collections: LauncherSlots<T>,
	from: SlotLocation,
	to: SlotLocation,
	pageCapacity: number,
	dockCapacity = collections.dock.length,
): MoveResult<T> {
	const pages = fixedPages(collections.pages, pageCapacity);
	const dock = [...collections.dock];
	const before = { pages: pages.map((page) => [...page]), dock: [...dock] };
	assertUniqueItems(before);

	if (sameSlot(from, to)) {
		return { pages, dock, location: to, transitionBatch: emptyTransitionBatch() };
	}

	if (from.kind === "dock" && to.kind === "dock") {
		const originalDock = [...dock];
		const [item] = dock.splice(from.slotIndex, 1);
		if (item === undefined) {
			return { pages, dock, location: from, transitionBatch: emptyTransitionBatch() };
		}
		const slotIndex = Math.min(to.slotIndex, dock.length);
		const direction = slotIndex > from.slotIndex ? "toward-start" : "toward-end";
		const displaced =
			direction === "toward-start"
				? originalDock.slice(from.slotIndex + 1, slotIndex + 1)
				: originalDock.slice(slotIndex, from.slotIndex).reverse();
		dock.splice(slotIndex, 0, item);
		return {
			pages,
			dock,
			location: { kind: "dock", slotIndex },
			transitionBatch: slotTransitionBatch(
				before,
				{ pages, dock },
				[...displaced, item],
				direction,
			),
		};
	}

	if (from.kind === "page" && to.kind === "page") {
		const moved = movePageSlot(pages, from, to, pageCapacity);
		return {
			pages: moved.pages,
			dock,
			location: moved.location,
			transitionBatch: moved.transitionBatch,
		};
	}

	if (from.kind === "page" && to.kind === "dock") {
		const page = pages[from.pageIndex];
		const pageItem = page?.[from.slotIndex];
		const dockItem = dock[to.slotIndex];
		if (!page || pageItem === undefined) {
			return { pages, dock, location: from, transitionBatch: emptyTransitionBatch() };
		}
		if (dock.length < dockCapacity) {
			const displaced = denseItems(page).slice(from.slotIndex + 1);
			const dockDisplaced = dock.slice(to.slotIndex);
			const pageItems = denseItems(page);
			pageItems.splice(from.slotIndex, 1);
			pages[from.pageIndex] = createPageSlots(pageItems, pageCapacity);
			const slotIndex = Math.min(to.slotIndex, dock.length);
			dock.splice(slotIndex, 0, pageItem);
			return {
				pages,
				dock,
				location: { kind: "dock", slotIndex },
				transitionBatch: slotTransitionBatch(
					before,
					{ pages, dock },
					[...displaced, ...dockDisplaced, pageItem],
					"toward-start",
				),
			};
		}
		if (dockItem === undefined) {
			return { pages, dock, location: from, transitionBatch: emptyTransitionBatch() };
		}
		page[from.slotIndex] = dockItem;
		dock[to.slotIndex] = pageItem;
		return {
			pages,
			dock,
			location: to,
			transitionBatch: slotTransitionBatch(before, { pages, dock }, [dockItem, pageItem], "direct"),
		};
	}

	if (from.kind === "dock" && to.kind === "page") {
		const page = pages[to.pageIndex];
		const dockItem = dock[from.slotIndex];
		if (!page || dockItem === undefined) {
			return { pages, dock, location: from, transitionBatch: emptyTransitionBatch() };
		}
		const pageItems = denseItems(page);
		const slotIndex = Math.min(to.slotIndex, pageItems.length, pageCapacity - 1);
		const pageItem = pageItems[slotIndex];
		if (pageItem === undefined) {
			const dockDisplaced = dock.slice(from.slotIndex + 1);
			dock.splice(from.slotIndex, 1);
			pageItems.splice(slotIndex, 0, dockItem);
			pages[to.pageIndex] = createPageSlots(pageItems, pageCapacity);
			return {
				pages,
				dock,
				location: { kind: "page", pageIndex: to.pageIndex, slotIndex },
				transitionBatch: slotTransitionBatch(
					before,
					{ pages, dock },
					[...dockDisplaced, dockItem],
					"toward-start",
				),
			};
		}
		dock[from.slotIndex] = pageItem;
		pageItems[slotIndex] = dockItem;
		pages[to.pageIndex] = createPageSlots(pageItems, pageCapacity);
		return {
			pages,
			dock,
			location: { kind: "page", pageIndex: to.pageIndex, slotIndex },
			transitionBatch: slotTransitionBatch(before, { pages, dock }, [pageItem, dockItem], "direct"),
		};
	}

	return { pages, dock, location: from, transitionBatch: emptyTransitionBatch() };
}
