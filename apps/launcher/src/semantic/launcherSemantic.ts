import { isLauncherFolder, type LauncherApp, type LauncherItem } from "../domain/apps";
import type { FolderPhase } from "../interaction/folderInput";
import type { PageSlot } from "../interaction/slots";

export type LauncherSemanticInteractionPhase =
	| "starting"
	| "idle"
	| "paging"
	| "dragging"
	| "folder-transition";

/**
 * Narrow input boundary for semantic HTML. Commands describe an existing
 * Launcher capability; the Scene remains responsible for validating the
 * current interaction state and executing the same model transition as Canvas.
 */
export type LauncherSemanticCommand =
	| {
			readonly type: "open-app";
			readonly scope: "desktop" | "dock";
			readonly appId: string;
	  }
	| {
			readonly type: "open-app";
			readonly scope: "folder";
			readonly folderId: string;
			readonly appId: string;
	  }
	| { readonly type: "open-folder"; readonly folderId: string }
	| { readonly type: "close-folder"; readonly folderId: string }
	| {
			readonly type: "move-page";
			readonly scope: "desktop";
			readonly direction: -1 | 1;
			readonly anchorItemId: string;
	  }
	| {
			readonly type: "move-page";
			readonly scope: "folder";
			readonly folderId: string;
			readonly direction: -1 | 1;
			readonly anchorItemId: string;
	  };

export interface LauncherSemanticItem {
	readonly id: string;
	readonly kind: "app" | "folder";
	readonly name: string;
	readonly slotIndex: number;
	readonly childCount?: number;
}

export interface LauncherSemanticPage {
	readonly pageIndex: number;
	readonly items: readonly LauncherSemanticItem[];
}

export interface LauncherSemanticFolder {
	readonly id: string;
	readonly name: string;
	readonly phase: FolderPhase;
	readonly pageIndex: number;
	readonly pageCount: number;
	readonly pages: readonly LauncherSemanticPage[];
}

export interface LauncherSemanticSnapshot {
	readonly pages: readonly LauncherSemanticPage[];
	readonly pageIndex: number;
	readonly pageCount: number;
	readonly dock: readonly LauncherSemanticItem[];
	readonly folder?: LauncherSemanticFolder;
	readonly interaction: {
		readonly phase: LauncherSemanticInteractionPhase;
	};
	/** The application surface or its opening hand-off currently owns interaction. */
	readonly applicationObscured: boolean;
	readonly visualAppNamesShown: boolean;
	readonly busy: boolean;
}

export interface LauncherSemanticFolderInput {
	readonly folder: { readonly id: string; readonly name: string };
	readonly itemPages: readonly (readonly PageSlot<LauncherApp>[])[];
	readonly pageIndex: number;
	readonly phase: FolderPhase;
}

export interface LauncherSemanticSnapshotInput {
	readonly pages: readonly (readonly PageSlot<LauncherItem>[])[];
	readonly pageIndex: number;
	readonly dock: readonly LauncherItem[];
	readonly folder?: LauncherSemanticFolderInput;
	readonly interactionPhase: LauncherSemanticInteractionPhase;
	readonly applicationObscured: boolean;
	readonly visualAppNamesShown: boolean;
}

function semanticItem(
	item: LauncherItem,
	slotIndex: number,
	previous: Readonly<LauncherSemanticItem> | undefined,
): LauncherSemanticItem {
	const next: LauncherSemanticItem = isLauncherFolder(item)
		? {
				id: item.id,
				kind: "folder",
				name: item.name,
				slotIndex,
				childCount: item.children.length,
			}
		: { id: item.id, kind: "app", name: item.name, slotIndex };
	return previous &&
		previous.id === next.id &&
		previous.kind === next.kind &&
		previous.name === next.name &&
		previous.slotIndex === next.slotIndex &&
		previous.childCount === next.childCount
		? previous
		: next;
}

function semanticPage<T extends LauncherItem>(
	page: readonly PageSlot<T>[],
	pageIndex: number,
	previous: Readonly<LauncherSemanticPage> | undefined,
): LauncherSemanticPage {
	const items: LauncherSemanticItem[] = [];
	for (let slotIndex = 0; slotIndex < page.length; slotIndex += 1) {
		const item = page[slotIndex];
		if (!item) continue;
		const previousItem = previous?.items[items.length];
		items.push(semanticItem(item, slotIndex, previousItem));
	}
	if (
		previous?.pageIndex === pageIndex &&
		previous.items.length === items.length &&
		items.every((item, index) => item === previous.items[index])
	) {
		return previous;
	}
	return { pageIndex, items };
}

function semanticPages<T extends LauncherItem>(
	pages: readonly (readonly PageSlot<T>[])[],
	previous: readonly Readonly<LauncherSemanticPage>[] | undefined,
): readonly LauncherSemanticPage[] {
	const next = pages.map((page, pageIndex) => semanticPage(page, pageIndex, previous?.[pageIndex]));
	return previous?.length === next.length && next.every((page, index) => page === previous[index])
		? previous
		: next;
}

function semanticDock(
	dock: readonly LauncherItem[],
	previous: readonly Readonly<LauncherSemanticItem>[] | undefined,
): readonly LauncherSemanticItem[] {
	const next = dock.map((item, slotIndex) => semanticItem(item, slotIndex, previous?.[slotIndex]));
	return previous?.length === next.length && next.every((item, index) => item === previous[index])
		? previous
		: next;
}

/**
 * Projects scene-owned launcher state into immutable, renderer-independent data.
 * Transitional coordinates and animation samples are deliberately absent, so
 * render frames that do not change launcher meaning produce the same snapshot.
 */
export function createLauncherSemanticSnapshot(
	input: Readonly<LauncherSemanticSnapshotInput>,
	previous?: Readonly<LauncherSemanticSnapshot>,
): LauncherSemanticSnapshot {
	const pages = semanticPages(input.pages, previous?.pages);
	const previousFolder =
		previous?.folder && input.folder && previous.folder.id === input.folder.folder.id
			? previous.folder
			: undefined;
	const folder = input.folder
		? {
				id: input.folder.folder.id,
				name: input.folder.folder.name,
				phase: input.folder.phase,
				pageIndex: input.folder.pageIndex,
				pageCount: input.folder.itemPages.length,
				pages: semanticPages(input.folder.itemPages, previousFolder?.pages),
			}
		: undefined;
	return {
		pages,
		pageIndex: input.pageIndex,
		pageCount: pages.length,
		dock: semanticDock(input.dock, previous?.dock),
		folder,
		interaction: { phase: input.interactionPhase },
		applicationObscured: input.applicationObscured,
		visualAppNamesShown: input.visualAppNamesShown,
		busy:
			input.applicationObscured ||
			input.interactionPhase === "starting" ||
			input.interactionPhase === "folder-transition",
	};
}
