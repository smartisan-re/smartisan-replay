import { createEffect, For, onCleanup, onMount, Show, type JSX } from "solid-js";
import type {
	LauncherDomFolderLayout,
	LauncherDomLayout,
	LauncherDomRect,
	LauncherSemanticProjection,
} from "./launcherDomLayout";
import type {
	LauncherSemanticCommand,
	LauncherSemanticFolder,
	LauncherSemanticInteractionPhase,
	LauncherSemanticItem,
	LauncherSemanticPage,
} from "./launcherSemantic";
import classes from "./LauncherSemanticTree.module.scss";

export interface LauncherSemanticTreeProps {
	readonly projection: Readonly<LauncherSemanticProjection>;
	readonly debugVisible: boolean;
	readonly onCommand: (command: Readonly<LauncherSemanticCommand>) => boolean;
}

type PendingPageFocus =
	| {
			readonly scope: "desktop";
			readonly targetPage: number;
			readonly preferredSlotIndex: number;
	  }
	| {
			readonly scope: "folder";
			readonly folderId: string;
			readonly targetPage: number;
			readonly preferredSlotIndex: number;
	  };

type PageFocusHandoff =
	| {
			readonly scope: "desktop";
			readonly preferredSlotIndex: number;
	  }
	| {
			readonly scope: "folder";
			readonly folderId: string;
			readonly preferredSlotIndex: number;
	  };

type DesktopPageFocusHandoff = Extract<PageFocusHandoff, { readonly scope: "desktop" }>;
type FolderPageFocusHandoff = Extract<PageFocusHandoff, { readonly scope: "folder" }>;

type FolderTransitionFocus = "passive" | "open-first-item" | "close-source";

type SemanticFocusTransaction =
	| {
			readonly scope: "desktop";
			readonly pageHandoff?: DesktopPageFocusHandoff;
	  }
	| {
			readonly scope: "folder";
			readonly folderId: string;
			readonly shellOwned: boolean;
			readonly transitionFocus: FolderTransitionFocus;
			readonly pageHandoff?: FolderPageFocusHandoff;
	  };

type FolderFocusTransaction = Extract<SemanticFocusTransaction, { readonly scope: "folder" }>;

interface ObservedSemanticProjection {
	readonly interactionPhase: LauncherSemanticInteractionPhase;
	readonly desktopPageIndex: number;
	readonly folder?: Pick<LauncherSemanticFolder, "id" | "phase" | "pageIndex">;
}

function rectStyle(rect: Readonly<LauncherDomRect>): JSX.CSSProperties {
	return {
		left: `${rect.x}px`,
		top: `${rect.y}px`,
		width: `${rect.width}px`,
		height: `${rect.height}px`,
	};
}

function debugTextClass(debugVisible: boolean) {
	return debugVisible ? classes.debugText : classes.visuallyHiddenText;
}

function SemanticItem(props: {
	readonly item: Readonly<LauncherSemanticItem>;
	readonly rect: Readonly<LauncherDomRect> | undefined;
	readonly focusable: boolean;
	readonly debugVisible: boolean;
	readonly onActivate?: () => boolean;
}) {
	const accessibleName = () =>
		props.item.kind === "folder"
			? `${props.item.name}，文件夹，共 ${props.item.childCount} 项`
			: props.item.name;
	return (
		<Show when={props.rect}>
			{(rect) => (
				<li class={classes.itemSlot} style={rectStyle(rect())}>
					<button
						type="button"
						class={classes.itemButton}
						aria-label={accessibleName()}
						aria-disabled={props.onActivate ? undefined : "true"}
						tabindex={props.focusable ? 0 : -1}
						data-launcher-item={props.item.id}
						data-item-kind={props.item.kind}
						data-slot-index={props.item.slotIndex}
						onKeyDown={(event) => {
							if (
								!props.onActivate ||
								event.repeat ||
								(event.key !== "Enter" && event.key !== " ")
							) {
								return;
							}
							// An accepted command owns this key press; a rejected command must
							// retain the button's native keyboard behavior.
							if (props.onActivate()) event.preventDefault();
						}}
						onClick={() => props.onActivate?.()}
					>
						<span class={debugTextClass(props.debugVisible)}>{props.item.name}</span>
						<Show when={props.item.kind === "folder"}>
							<span class={debugTextClass(props.debugVisible)}>
								，文件夹，共 {props.item.childCount} 项
							</span>
						</Show>
					</button>
				</li>
			)}
		</Show>
	);
}

function SemanticPage(props: {
	readonly page: Readonly<LauncherSemanticPage>;
	readonly current: boolean;
	readonly obscured: boolean;
	readonly scope: "desktop" | "folder";
	readonly cellRects: readonly Readonly<LauncherDomRect>[];
	readonly pageOffsetX: number;
	readonly debugVisible: boolean;
	readonly onActivateItem?: (item: Readonly<LauncherSemanticItem>) => boolean;
}) {
	const pageNumber = () => props.page.pageIndex + 1;
	const focusable = () => props.current && !props.obscured;
	return (
		<section
			class={classes.semanticPage}
			style={{ transform: `translateX(${props.pageOffsetX}px)` }}
			aria-label={`${props.scope === "desktop" ? "桌面" : "文件夹"}第 ${pageNumber()} 页`}
			aria-current={props.current ? "page" : undefined}
			aria-hidden={props.obscured || !props.current ? "true" : undefined}
			data-page-index={props.page.pageIndex}
		>
			<h3 class={debugTextClass(props.debugVisible)}>第 {pageNumber()} 页</h3>
			<ol class={classes.itemList}>
				<For each={props.page.items}>
					{(item) => (
						<SemanticItem
							item={item}
							rect={props.cellRects[item.slotIndex]}
							focusable={focusable()}
							debugVisible={props.debugVisible}
							onActivate={
								focusable() && props.onActivateItem
									? () => props.onActivateItem?.(item) ?? false
									: undefined
							}
						/>
					)}
				</For>
			</ol>
		</section>
	);
}

function semanticSurfaceStyle(layout: Readonly<LauncherDomLayout>): JSX.CSSProperties {
	return {
		width: `${layout.viewport.width}px`,
		height: `${layout.viewport.height}px`,
		transform: `translate(${layout.transform.x}px, ${layout.transform.y}px) scale(${layout.transform.scale})`,
	};
}

function folderPagesStyle(folder: Readonly<LauncherDomFolderLayout>): JSX.CSSProperties {
	return {
		left: `${folder.clip.x}px`,
		top: `${folder.clip.y}px`,
		width: `${folder.clip.width}px`,
		height: `${folder.clip.height}px`,
	};
}

export function LauncherSemanticTree(props: LauncherSemanticTreeProps) {
	const snapshot = () => props.projection.snapshot;
	const layout = () => props.projection.layout;
	const folderOpen = () => snapshot().folder !== undefined;
	const commandsEnabled = () =>
		!snapshot().applicationObscured && snapshot().interaction.phase === "idle";
	let root: HTMLElement | undefined;
	let focusTransaction: SemanticFocusTransaction = { scope: "desktop" };
	let observedProjection: ObservedSemanticProjection | undefined;

	const findItemButton = (scope: ParentNode, itemId: string) =>
		[...scope.querySelectorAll<HTMLButtonElement>("button[data-launcher-item]")].find(
			(button) => button.dataset.launcherItem === itemId,
		);
	const findFolderDialog = (folderId: string) =>
		[...(root?.querySelectorAll<HTMLElement>("[data-folder-id]") ?? [])].find(
			(candidate) => candidate.dataset.folderId === folderId,
		);
	const folderFocusTransaction = (folderId: string): FolderFocusTransaction =>
		focusTransaction.scope === "folder" && focusTransaction.folderId === folderId
			? focusTransaction
			: { scope: "folder", folderId, shellOwned: false, transitionFocus: "passive" };
	const focusFolderTransitionShell = (folderId: string) => {
		const dialog = findFolderDialog(folderId);
		if (!dialog) return false;
		if (document.activeElement !== dialog) dialog.focus({ preventScroll: true });
		return document.activeElement === dialog;
	};
	const ownFolderTransitionShell = (folderId: string) => {
		const current = folderFocusTransaction(folderId);
		const shellOwned = focusFolderTransitionShell(folderId);
		focusTransaction = shellOwned ? { ...current, shellOwned: true } : current;
	};
	const focusDesktopTransitionShell = () => {
		if (!root) return false;
		if (document.activeElement !== root) root.focus({ preventScroll: true });
		return document.activeElement === root;
	};
	const ownPageFocusHandoff = (handoff: Readonly<PageFocusHandoff>) => {
		if (handoff.scope === "desktop") {
			focusTransaction = { scope: "desktop", pageHandoff: handoff };
			focusDesktopTransitionShell();
			return;
		}
		const current = folderFocusTransaction(handoff.folderId);
		focusTransaction = { ...current, pageHandoff: handoff };
		ownFolderTransitionShell(handoff.folderId);
	};
	const focusedPageHandoff = (
		scope: "desktop" | "folder",
		folderId?: string,
	): PageFocusHandoff | undefined => {
		if (
			!(document.activeElement instanceof HTMLElement) ||
			!root?.contains(document.activeElement)
		) {
			return undefined;
		}
		const button = document.activeElement.closest<HTMLButtonElement>("button[data-launcher-item]");
		const preferredSlotIndex = Number(button?.dataset.slotIndex);
		if (!button || !Number.isInteger(preferredSlotIndex)) return undefined;
		if (scope === "desktop") {
			return button.closest("[data-launcher-pages]")
				? { scope: "desktop", preferredSlotIndex }
				: undefined;
		}
		const dialog = button.closest<HTMLElement>("[data-folder-id]");
		return dialog?.dataset.folderId === folderId && folderId
			? { scope: "folder", folderId, preferredSlotIndex }
			: undefined;
	};

	const focusFirstFolderItem = (folderId: string) => {
		queueMicrotask(() => {
			if (snapshot().folder?.id !== folderId || snapshot().folder?.phase !== "open") return;
			const dialog = findFolderDialog(folderId);
			const firstItem = dialog?.querySelector<HTMLButtonElement>(
				'section[aria-current="page"] button[data-launcher-item][tabindex="0"]',
			);
			firstItem?.focus({ preventScroll: true });
			if (focusTransaction.scope === "folder" && focusTransaction.folderId === folderId) {
				focusTransaction = {
					...focusTransaction,
					shellOwned: document.activeElement === firstItem ? false : focusTransaction.shellOwned,
					transitionFocus: "passive",
				};
			}
		});
	};

	const isCurrentFocusableButton = (button: HTMLButtonElement) =>
		button.tabIndex === 0 && !button.closest('[aria-hidden="true"]');

	const restoreFolderSourceFocus = (folderId: string) => {
		queueMicrotask(() => {
			if (snapshot().folder || !root) return;
			const source = findItemButton(root, folderId);
			const sourceSlotIndex = Number(source?.dataset.slotIndex);
			if (source && isCurrentFocusableButton(source)) {
				source.focus({ preventScroll: true });
				return;
			}

			// Desktop paging is intentionally allowed while the folder closes. If
			// its source page is no longer current, never restore focus into that
			// aria-hidden page: preserve the source slot when possible, then use the
			// target page's last item just like keyboard page focus migration.
			const currentPage = root.querySelector<HTMLElement>(
				'[data-launcher-pages] section[aria-current="page"]:not([aria-hidden="true"])',
			);
			const candidates = [
				...(currentPage?.querySelectorAll<HTMLButtonElement>(
					'button[data-launcher-item][tabindex="0"]',
				) ?? []),
			];
			const fallback =
				candidates.find((button) => Number(button.dataset.slotIndex) === sourceSlotIndex) ??
				candidates.at(-1);
			fallback?.focus({ preventScroll: true });
		});
	};

	const findPageElement = (scope: ParentNode, pageIndex: number) =>
		[...scope.querySelectorAll<HTMLElement>("section[data-page-index]")].find(
			(page) => Number(page.dataset.pageIndex) === pageIndex,
		);

	const focusPageItem = (pending: Readonly<PendingPageFocus>) => {
		const currentSnapshot = snapshot();
		const page =
			pending.scope === "desktop"
				? currentSnapshot.pages[pending.targetPage]
				: currentSnapshot.folder?.id === pending.folderId
					? currentSnapshot.folder.pages[pending.targetPage]
					: undefined;
		const item =
			page?.items.find((candidate) => candidate.slotIndex === pending.preferredSlotIndex) ??
			page?.items[page.items.length - 1];
		if (!item) return;

		queueMicrotask(() => {
			const latestSnapshot = snapshot();
			if (!root) return;
			let pageScope: ParentNode | undefined;
			if (pending.scope === "desktop") {
				if (latestSnapshot.folder || latestSnapshot.pageIndex !== pending.targetPage) return;
				pageScope = root.querySelector<HTMLElement>("[data-launcher-pages]") ?? undefined;
			} else {
				const folder = latestSnapshot.folder;
				if (
					folder?.id !== pending.folderId ||
					folder.phase !== "open" ||
					folder.pageIndex !== pending.targetPage
				) {
					return;
				}
				pageScope = [...root.querySelectorAll<HTMLElement>("[data-folder-id]")].find(
					(dialog) => dialog.dataset.folderId === pending.folderId,
				);
			}
			const pageElement = pageScope ? findPageElement(pageScope, pending.targetPage) : undefined;
			if (pageElement?.getAttribute("aria-current") !== "page") return;
			findItemButton(pageElement, item.id)?.focus({ preventScroll: true });
		});
	};

	const requestFolderOpen = (folderId: string) => {
		const previousTransaction = focusTransaction;
		focusTransaction = {
			scope: "folder",
			folderId,
			shellOwned: false,
			transitionFocus: "open-first-item",
		};
		const accepted = props.onCommand({ type: "open-folder", folderId });
		if (!accepted) {
			focusTransaction = previousTransaction;
		}
		return accepted;
	};
	const requestDesktopItemOpen = (item: Readonly<LauncherSemanticItem>) =>
		item.kind === "folder"
			? requestFolderOpen(item.id)
			: props.onCommand({ type: "open-app", scope: "desktop", appId: item.id });
	const requestDockItemOpen = (item: Readonly<LauncherSemanticItem>) =>
		item.kind === "folder"
			? requestFolderOpen(item.id)
			: props.onCommand({ type: "open-app", scope: "dock", appId: item.id });
	const requestFolderItemOpen = (folderId: string, item: Readonly<LauncherSemanticItem>) =>
		item.kind === "app" &&
		props.onCommand({ type: "open-app", scope: "folder", folderId, appId: item.id });

	const onDocumentKeyDown = (event: KeyboardEvent) => {
		if (event.defaultPrevented) return;
		if (event.key === "Escape") {
			const folderId =
				snapshot().folder?.id ??
				(focusTransaction.scope === "folder" ? focusTransaction.folderId : undefined);
			if (!folderId) return;
			const activeBefore =
				document.activeElement instanceof HTMLElement ? document.activeElement : undefined;
			const previousTransaction = focusTransaction;
			focusTransaction = {
				...folderFocusTransaction(folderId),
				transitionFocus: "close-source",
			};
			ownFolderTransitionShell(folderId);
			if (!props.onCommand({ type: "close-folder", folderId })) {
				focusTransaction = previousTransaction;
				activeBefore?.focus({ preventScroll: true });
				return;
			}
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		if (
			event.repeat ||
			(event.key !== "ArrowLeft" && event.key !== "ArrowRight") ||
			!(document.activeElement instanceof HTMLElement) ||
			!root?.contains(document.activeElement)
		) {
			return;
		}

		const button = document.activeElement.closest<HTMLButtonElement>("button[data-launcher-item]");
		const pageElement = button?.closest<HTMLElement>("section[data-page-index]");
		if (
			!button ||
			!pageElement ||
			pageElement.getAttribute("aria-current") !== "page" ||
			snapshot().interaction.phase !== "idle"
		) {
			return;
		}
		const anchorItemId = button.dataset.launcherItem;
		const preferredSlotIndex = Number(button.dataset.slotIndex);
		const direction = event.key === "ArrowLeft" ? -1 : 1;
		if (!anchorItemId || !Number.isInteger(preferredSlotIndex)) return;

		const folder = snapshot().folder;
		let command: LauncherSemanticCommand;
		let handoff: PageFocusHandoff;
		if (folder) {
			const dialog = button.closest<HTMLElement>("[data-folder-id]");
			if (
				folder.phase !== "open" ||
				dialog?.dataset.folderId !== folder.id ||
				Number(pageElement.dataset.pageIndex) !== folder.pageIndex
			) {
				return;
			}
			const targetPage = folder.pageIndex + direction;
			if (targetPage < 0 || targetPage >= folder.pageCount) return;
			command = {
				type: "move-page",
				scope: "folder",
				folderId: folder.id,
				direction,
				anchorItemId,
			};
			handoff = {
				scope: "folder",
				folderId: folder.id,
				preferredSlotIndex,
			};
		} else {
			if (
				!button.closest("[data-launcher-pages]") ||
				Number(pageElement.dataset.pageIndex) !== snapshot().pageIndex
			) {
				return;
			}
			const targetPage = snapshot().pageIndex + direction;
			if (targetPage < 0 || targetPage >= snapshot().pageCount) return;
			command = { type: "move-page", scope: "desktop", direction, anchorItemId };
			handoff = { scope: "desktop", preferredSlotIndex };
		}

		const activeBefore = document.activeElement;
		const previousTransaction = focusTransaction;
		// Park focus before dispatch: the Scene may synchronously publish a paging
		// projection whose old current page is already aria-hidden.
		ownPageFocusHandoff(handoff);
		if (!props.onCommand(command)) {
			focusTransaction = previousTransaction;
			if (activeBefore instanceof HTMLElement) activeBefore.focus({ preventScroll: true });
			return;
		}
		event.preventDefault();
		event.stopPropagation();
	};

	onMount(() => document.addEventListener("keydown", onDocumentKeyDown));
	onCleanup(() => document.removeEventListener("keydown", onDocumentKeyDown));

	createEffect(() => {
		const currentSnapshot = snapshot();
		if (
			currentSnapshot.applicationObscured &&
			document.activeElement instanceof HTMLElement &&
			root?.contains(document.activeElement)
		) {
			document.activeElement.blur();
		}
		const folder = currentSnapshot.folder;
		const observedFolder = observedProjection?.folder;
		const folderTransitionStarted =
			folder !== undefined &&
			folder.phase !== "open" &&
			(observedFolder?.id !== folder.id || observedFolder.phase !== folder.phase);
		if (folder && folderTransitionStarted) {
			const current = folderFocusTransaction(folder.id);
			const transitionFocus =
				folder.phase === "opening"
					? current.transitionFocus === "open-first-item"
						? "open-first-item"
						: "passive"
					: current.transitionFocus === "close-source"
						? "close-source"
						: "passive";
			focusTransaction = { ...current, transitionFocus };
			// Every aria-modal transition needs one focus owner. A Canvas transition
			// owns only this outline-free shell; semantic commands explicitly opt in
			// to moving focus to a child or back to the source folder.
			ownFolderTransitionShell(folder.id);
		}
		if (
			folder?.phase === "open" &&
			(observedFolder?.id !== folder.id || observedFolder.phase !== "open")
		) {
			if (focusTransaction.scope !== "folder" || focusTransaction.folderId !== folder.id) {
				focusTransaction = {
					scope: "folder",
					folderId: folder.id,
					shellOwned: false,
					transitionFocus: "passive",
				};
			}
			if (!focusTransaction.shellOwned) ownFolderTransitionShell(folder.id);
			if (
				focusTransaction.scope === "folder" &&
				focusTransaction.folderId === folder.id &&
				focusTransaction.shellOwned &&
				focusTransaction.transitionFocus === "open-first-item"
			) {
				focusFirstFolderItem(folder.id);
			}
		}
		if (!folder && observedFolder) {
			if (focusTransaction.scope === "folder" && focusTransaction.folderId === observedFolder.id) {
				const folderId = focusTransaction.folderId;
				const restoreSource = focusTransaction.transitionFocus === "close-source";
				focusTransaction = { scope: "desktop" };
				if (restoreSource) restoreFolderSourceFocus(folderId);
			} else {
				focusTransaction = { scope: "desktop" };
			}
		}

		const folderPagingStarted =
			folder?.phase === "open" &&
			currentSnapshot.interaction.phase === "paging" &&
			observedProjection?.interactionPhase !== "paging";
		const folderPageChanged =
			folder?.phase === "open" &&
			observedFolder?.id === folder.id &&
			observedFolder.pageIndex !== folder.pageIndex;
		const desktopPagingStarted =
			!folder &&
			currentSnapshot.interaction.phase === "paging" &&
			observedProjection?.interactionPhase !== "paging";
		const desktopPageChanged =
			!folder &&
			observedProjection !== undefined &&
			observedProjection.desktopPageIndex !== currentSnapshot.pageIndex;

		if (folder && (folderPagingStarted || folderPageChanged)) {
			const handoff = focusedPageHandoff("folder", folder.id);
			if (handoff) ownPageFocusHandoff(handoff);
		} else if (desktopPagingStarted || desktopPageChanged) {
			const handoff = focusedPageHandoff("desktop");
			if (handoff) ownPageFocusHandoff(handoff);
		}

		const handoff = focusTransaction.pageHandoff;
		if (handoff?.scope === "desktop" && !folder && currentSnapshot.interaction.phase === "idle") {
			focusTransaction = { scope: "desktop" };
			focusPageItem({
				...handoff,
				targetPage: currentSnapshot.pageIndex,
			});
		} else if (
			handoff?.scope === "folder" &&
			folder?.id === handoff.folderId &&
			folder.phase === "open" &&
			currentSnapshot.interaction.phase === "idle"
		) {
			const current = folderFocusTransaction(handoff.folderId);
			focusTransaction = { ...current, pageHandoff: undefined, shellOwned: false };
			focusPageItem({ ...handoff, targetPage: folder.pageIndex });
		}
		observedProjection = {
			interactionPhase: currentSnapshot.interaction.phase,
			desktopPageIndex: currentSnapshot.pageIndex,
			folder: folder
				? { id: folder.id, phase: folder.phase, pageIndex: folder.pageIndex }
				: undefined,
		};
	});

	return (
		<section
			ref={(element) => {
				root = element;
			}}
			class={classes.root}
			aria-label="Smartisan 桌面"
			aria-busy={snapshot().busy ? "true" : "false"}
			aria-hidden={snapshot().applicationObscured ? "true" : undefined}
			inert={snapshot().applicationObscured}
			tabindex={-1}
			data-launcher-semantic-tree
			data-application-obscured={String(snapshot().applicationObscured)}
			data-visible={String(props.debugVisible)}
			data-visual-app-names={String(snapshot().visualAppNamesShown)}
		>
			<div class={classes.designSurface} style={semanticSurfaceStyle(layout())}>
				<div
					class={classes.summary}
					aria-hidden={folderOpen() ? "true" : undefined}
					data-launcher-desktop-summary
				>
					<h1 class={debugTextClass(props.debugVisible)}>Smartisan 桌面</h1>
					<p
						class={debugTextClass(props.debugVisible)}
						role="status"
						aria-live="polite"
						aria-atomic="true"
					>
						桌面第 {snapshot().pageIndex + 1} 页，共 {snapshot().pageCount} 页
					</p>
				</div>
				<div class={classes.desktopPages} data-launcher-pages>
					<For each={snapshot().pages}>
						{(page) => (
							<SemanticPage
								page={page}
								current={page.pageIndex === snapshot().pageIndex}
								obscured={folderOpen()}
								scope="desktop"
								cellRects={layout().desktopCellRects}
								pageOffsetX={(page.pageIndex - snapshot().pageIndex) * layout().viewport.width}
								debugVisible={props.debugVisible}
								onActivateItem={
									commandsEnabled() && !folderOpen() ? requestDesktopItemOpen : undefined
								}
							/>
						)}
					</For>
				</div>
				<nav
					class={classes.dock}
					aria-label="常驻应用"
					aria-hidden={folderOpen() ? "true" : undefined}
				>
					<h2 class={debugTextClass(props.debugVisible)}>常驻应用</h2>
					<ol class={classes.itemList}>
						<For each={snapshot().dock}>
							{(item) => (
								<SemanticItem
									item={item}
									rect={layout().dockCellRects[item.slotIndex]}
									focusable={!folderOpen()}
									debugVisible={props.debugVisible}
									onActivate={
										commandsEnabled() && !folderOpen() ? () => requestDockItemOpen(item) : undefined
									}
								/>
							)}
						</For>
					</ol>
				</nav>
				<Show when={snapshot().folder}>
					{(folder) => (
						<section
							class={classes.folderDialog}
							role="dialog"
							aria-modal="true"
							aria-label={`${folder().name}文件夹`}
							aria-busy={folder().phase === "open" ? "false" : "true"}
							tabindex={-1}
							data-folder-id={folder().id}
							data-folder-phase={folder().phase}
						>
							<div class={classes.summary}>
								<h2 class={debugTextClass(props.debugVisible)}>{folder().name}</h2>
								<p
									class={debugTextClass(props.debugVisible)}
									role="status"
									aria-live="polite"
									aria-atomic="true"
								>
									文件夹第 {folder().pageIndex + 1} 页，共 {folder().pageCount} 页
								</p>
							</div>
							<div class={classes.folderPages} style={folderPagesStyle(layout().folder)}>
								<For each={folder().pages}>
									{(page) => (
										<SemanticPage
											page={page}
											current={page.pageIndex === folder().pageIndex}
											obscured={folder().phase !== "open"}
											scope="folder"
											cellRects={layout().folder.cellRects}
											pageOffsetX={
												(page.pageIndex - folder().pageIndex) * layout().folder.pageStride
											}
											debugVisible={props.debugVisible}
											onActivateItem={
												commandsEnabled() && folder().phase === "open"
													? (item) => requestFolderItemOpen(folder().id, item)
													: undefined
											}
										/>
									)}
								</For>
							</div>
						</section>
					)}
				</Show>
			</div>
		</section>
	);
}
