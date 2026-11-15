import {
	DESIGN_WIDTH,
	DEFAULT_DESKTOP_LAYOUT,
	dockGeometry,
	type DesktopLayout,
	type DockTrashPlacement,
	type ResolvedFolderGeometry,
} from "../layout/design";
import { isOriginalHorizontalGesture, ORIGINAL_TOUCH_SLOP } from "./pagerPolicy";

export const GESTURE_SLOP = ORIGINAL_TOUCH_SLOP;
export const LONG_PRESS_MS = 500;
export const DESKTOP_EDGE_PAGE_DELAY_MS = 800;
export const FOLDER_EDGE_PAGE_DELAY_MS = 0;
// SwitchPageNode only arms a page switch inside the outermost 50 px.
export const EDGE_PAGE_ZONE = 50;

export interface Point {
	x: number;
	y: number;
}

export function trashPlacementForDockDrag(
	slotIndex: number,
	itemCount: number,
): DockTrashPlacement | undefined {
	if (itemCount <= 1) return "center";
	if (slotIndex === 0) return "right";
	if (slotIndex === itemCount - 1) return "left";
	return undefined;
}

export function distanceBetween(first: Point, second: Point) {
	return Math.hypot(second.x - first.x, second.y - first.y);
}

export function dragGrabOffset(itemCenter: Point, pointer: Point): Point {
	return { x: itemCenter.x - pointer.x, y: itemCenter.y - pointer.y };
}

export function applyDragGrabOffset(pointer: Point, offset: Point): Point {
	return { x: pointer.x + offset.x, y: pointer.y + offset.y };
}

export function isHorizontalGesture(start: Point, current: Point) {
	return isOriginalHorizontalGesture(start, current);
}

export function pointToCellIndex(
	layout: Readonly<DesktopLayout>,
	point: Point,
): number | undefined {
	if (
		point.x < 0 ||
		point.x >= layout.viewport.width ||
		point.y < layout.gridTop ||
		point.y >= layout.dockTop
	) {
		return undefined;
	}

	const column = Math.floor((point.x / layout.viewport.width) * layout.mode.columns);
	const row = Math.floor((point.y - layout.gridTop) / layout.cellHeight);
	const index = row * layout.mode.columns + column;
	return index >= 0 && index < layout.mode.capacity ? index : undefined;
}

export function pointToFolderCellIndex(
	point: Point,
	folder: Readonly<ResolvedFolderGeometry> = DEFAULT_DESKTOP_LAYOUT.folder,
): number | undefined {
	const clip = folder.pageClip;
	if (
		point.x < clip.x ||
		point.x >= clip.x + clip.width ||
		point.y < clip.y ||
		point.y >= clip.y + clip.height
	) {
		return undefined;
	}

	const column = Math.floor(((point.x - clip.x) / clip.width) * folder.gridColumns);
	const row = Math.floor(((point.y - clip.y) / clip.height) * folder.gridRows);
	return row * folder.gridColumns + column;
}

export function pointToDockIndex(
	layout: Readonly<DesktopLayout>,
	point: Point,
	itemCount: number,
): number | undefined {
	const geometry = dockGeometry(itemCount, undefined, layout.viewport.width);
	if (
		point.x < geometry.left ||
		point.x >= geometry.right ||
		point.y < layout.dockTop ||
		point.y >= layout.dockBottom ||
		geometry.spacing === 0
	) {
		return undefined;
	}

	const index = Math.floor((point.x - geometry.left) / geometry.spacing);
	return index >= 0 && index < itemCount ? index : undefined;
}

export function edgePageDirection(
	point: Point,
	pageIndex: number,
	pageCount: number,
	viewportWidth: number = DESIGN_WIDTH,
): -1 | 1 | undefined {
	if (point.x < EDGE_PAGE_ZONE && pageIndex > 0) return -1;
	if (point.x > viewportWidth - EDGE_PAGE_ZONE && pageIndex < pageCount - 1) return 1;
	return undefined;
}

export function folderEdgePageDirection(
	point: Point,
	pageIndex: number,
	pageCount: number,
	viewportWidth: number = DESIGN_WIDTH,
): -1 | 1 | undefined {
	return edgePageDirection(point, pageIndex, pageCount, viewportWidth);
}

export function reorderItem<T>(items: readonly T[], from: number, to: number): T[] {
	if (from === to) return [...items];
	if (from < 0 || from >= items.length || to < 0 || to >= items.length) return [...items];

	const next = [...items];
	const [item] = next.splice(from, 1);
	next.splice(to, 0, item!);
	return next;
}
