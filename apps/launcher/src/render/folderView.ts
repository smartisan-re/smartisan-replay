import { Container, Graphics, Sprite, Text, Texture } from "pixi.js";
import type { LauncherApp, LauncherFolder } from "../domain/apps";
import {
	DEFAULT_DESKTOP_LAYOUT,
	folderOpenContentBounds,
	folderPreviewGeometry,
	folderPreviewGridSize,
	folderPreviewSize,
	folderPreviewIconCenter,
	type DesktopLayout,
	type FolderOpenBounds,
	type ResolvedFolderGeometry,
} from "../layout/design";
import type { LauncherTheme, LauncherThemeModeAssets } from "../theme/contract";
import { pixiThemeTextStyle } from "../theme/text";
import { createPageDots, type PageDotsView } from "./pageDots";
import type { ThemeIconTextureResolver } from "./themeIconRenderer";

export interface OpenFolderView {
	bookcase: Container;
	cover: Container;
	root: Container;
	itemsRoot: Container;
	itemsMask: Graphics;
	dots: PageDotsView | undefined;
	title: Text;
}

export function setFolderItemsClipBounds(itemsMask: Graphics, bounds: Readonly<FolderOpenBounds>) {
	itemsMask.position.set(bounds.x, bounds.y);
	itemsMask.scale.set(bounds.width, bounds.height);
}

function createOpenFolderSurface(
	textureUrl: string,
	textureScale: number,
	folder: Readonly<ResolvedFolderGeometry>,
) {
	// Source: `FolderPageView.Q0()` creates both bookcase nodes from the fixed
	// MODE_9 folder geometry (`folder_bookcase_* = 1080 x 1356`) and only then
	// assigns the active theme texture. Keep that geometry on the inner Sprite;
	// the outer Container exclusively owns open/close projection and scale so a
	// theme texture's source pixels can never become runtime layout dimensions.
	// `textureScale` is a theme-resource adaptation inside that geometry; it does
	// not alter child layout or the spatial transition root.
	const root = new Container();
	root.position.set(folder.viewport.width / 2, folder.bookcaseTop + folder.bookcaseHeight / 2);
	const texture = new Sprite(Texture.from(textureUrl));
	texture.anchor.set(0.5);
	texture.width = folder.bookcaseWidth * textureScale;
	texture.height = folder.bookcaseHeight * textureScale;
	root.addChild(texture);
	return root;
}

/**
 * Source: original `FolderPageView` completion callback `b.n.f()` calls
 * `S0()`, and only `S0()` enables each folder page's scissor via `c(true)`.
 * The opening trajectory therefore completes before stable paging clipping
 * owns the child render. Closing uses the same transition ownership in reverse.
 */
export function setFolderItemsClip(itemsRoot: Container, itemsMask: Graphics, enabled: boolean) {
	if (enabled) {
		// Pixi's stencil pass needs the Graphics renderable while it is assigned;
		// assigning it as a mask removes it from the normal display build.
		itemsMask.renderable = true;
		itemsRoot.mask = itemsMask;
		return;
	}
	// Detaching a stencil mask puts it back into the normal display build. Turn
	// the white geometry off only after detaching so it cannot become a panel.
	itemsRoot.mask = null;
	itemsMask.renderable = false;
}

export function folderPreviewRenderedIconSize(layout: Readonly<DesktopLayout>, itemCount: number) {
	const preview = folderPreviewGeometry(layout, itemCount);
	// `FolderIcons` reuses the complete cached 246px icon/shadow texture and
	// scales that node to the layout's 2x2/3x3 slot side. The visible artwork
	// inside it remains `icon_size_origin / icon_size_with_shadow` of this size.
	return preview.iconSideLength;
}

/**
 * The closed preview follows the active desktop mode, but opened children use
 * the original fixed MODE_9 folder Cell metrics. Derive the transition endpoint
 * from both rendered sizes so MODE_16/20 cannot inherit the desktop icon scale.
 */
export function folderChildClosedScale(layout: Readonly<DesktopLayout>, itemCount: number) {
	return (
		folderPreviewRenderedIconSize(layout, itemCount) /
		layout.folder.cellContentMetrics.iconSizeWithShadow
	);
}

export function updateFolderPreviewGraphic(
	root: Container,
	items: readonly LauncherApp[] | undefined,
	itemCount: number,
	layout: Readonly<DesktopLayout>,
	icons: ThemeIconTextureResolver,
) {
	const iconLayerEnd = root.children.length;
	if (iconLayerEnd > 1) {
		for (const child of root.removeChildren(1, iconLayerEnd)) child.destroy({ children: true });
	}
	if (!items) return;
	const gridSize = folderPreviewGridSize(itemCount);
	const renderedIconSize = folderPreviewRenderedIconSize(layout, itemCount);
	items.slice(0, gridSize * gridSize).forEach((child, index) => {
		const icon = new Sprite(icons.textureFor(child));
		icon.anchor.set(0.5);
		icon.width = renderedIconSize;
		icon.height = renderedIconSize;
		icon.position.copyFrom(folderPreviewIconCenter(layout, itemCount, index));
		root.addChild(icon);
	});
}

function createFolderPreviewGraphic(
	folder: LauncherFolder,
	pageIndex: number,
	modeAssets: Readonly<LauncherThemeModeAssets>,
	layout: Readonly<DesktopLayout>,
	icons: ThemeIconTextureResolver,
) {
	const itemCount = folder.children.length;
	const pageCapacity = layout.folder.gridColumns * layout.folder.gridRows;
	const root = createFolderPreviewSurface(modeAssets, layout, itemCount);
	const start = pageIndex * pageCapacity;
	updateFolderPreviewGraphic(
		root,
		folder.children.slice(start, start + pageCapacity),
		itemCount,
		layout,
		icons,
	);

	return root;
}

function createFolderPreviewSurface(
	modeAssets: Readonly<LauncherThemeModeAssets>,
	layout: Readonly<DesktopLayout>,
	itemCount: number,
) {
	const gridSize = folderPreviewGridSize(itemCount);
	const root = new Container();
	const bookcase = new Sprite(
		Texture.from(
			gridSize === 2 ? modeAssets.folderPreviews.twoByTwo : modeAssets.folderPreviews.threeByThree,
		),
	);
	bookcase.anchor.set(0.5);
	bookcase.width = folderPreviewSize(layout);
	bookcase.height = folderPreviewSize(layout);
	root.addChild(bookcase);
	return root;
}

export function createFolderPreview(
	folder: LauncherFolder,
	modeAssets: Readonly<LauncherThemeModeAssets>,
	layout: Readonly<DesktopLayout>,
	icons: ThemeIconTextureResolver,
	pageIndex = 0,
) {
	// Cell owns the name-dependent `icon_offset_y`; keeping the preview centered
	// here lets app icons and closed folders share one presentation path.
	return createFolderPreviewGraphic(folder, pageIndex, modeAssets, layout, icons);
}

export function createFolderTransitionPreview(
	folder: LauncherFolder,
	modeAssets: Readonly<LauncherThemeModeAssets>,
	layout: Readonly<DesktopLayout>,
) {
	// Source: `FolderPageView.k(boolean)` animates only `e0`, the selected
	// `folder_2_2`/`folder_3_3` bookcase surface. Open-folder Cell nodes keep
	// ownership of their icons while position and scale animate; duplicating the
	// icons here makes a static destination copy cover that motion on close.
	return createFolderPreviewSurface(modeAssets, layout, folder.children.length);
}

export function createOpenFolderView(
	folder: LauncherFolder,
	pageCount: number,
	theme: Readonly<LauncherTheme>,
	layout: Readonly<DesktopLayout> = DEFAULT_DESKTOP_LAYOUT,
): OpenFolderView {
	const root = new Container();
	const openTextureScale = theme.assets.folder.openTextureScale ?? 1;
	const bookcase = createOpenFolderSurface(
		theme.assets.folder.bookcase,
		openTextureScale,
		layout.folder,
	);

	const itemsRoot = new Container();
	const itemsClip = folderOpenContentBounds(theme.assets.folder, layout.folder);
	const itemsMask = new Graphics().rect(0, 0, 1, 1).fill(0xffffff);
	setFolderItemsClipBounds(itemsMask, itemsClip);
	setFolderItemsClip(itemsRoot, itemsMask, false);
	const cover = createOpenFolderSurface(theme.assets.folder.cover, openTextureScale, layout.folder);

	const title = new Text({
		text: folder.name,
		anchor: 0.5,
		position: { x: layout.viewport.width / 2, y: layout.folder.titleY },
		style: {
			...pixiThemeTextStyle(theme.tokens.folderTitle),
			fontFamily: "Smartisan Compact CNS, sans-serif",
			fontSize: layout.folder.titleFontSize,
		},
	});
	title.alpha = theme.tokens.folderTitle.alpha ?? 1;
	const dots =
		pageCount > 1
			? createPageDots(pageCount, layout.folder.dotY, theme.assets.pageDots, layout)
			: undefined;
	if (dots) dots.root.visible = false;

	root.addChild(bookcase, itemsRoot, cover, itemsMask, title);
	if (dots) root.addChild(dots.root);
	return { bookcase, cover, dots, root, itemsRoot, itemsMask, title };
}
