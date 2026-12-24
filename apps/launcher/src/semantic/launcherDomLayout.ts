import {
	cellCenter,
	dockGeometry,
	folderCellCenter,
	type DesktopLayout,
	type FolderOpenBounds,
	type LauncherViewportSize,
	type ViewportTransform,
} from "../layout/design";
import type { LauncherSemanticSnapshot } from "./launcherSemantic";

export interface LauncherDomRect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

export interface LauncherDomFolderLayout {
	readonly clip: Readonly<FolderOpenBounds>;
	readonly pageStride: number;
	readonly cellRects: readonly Readonly<LauncherDomRect>[];
}

export interface LauncherDomLayout {
	readonly viewport: Readonly<LauncherViewportSize>;
	readonly transform: Readonly<ViewportTransform>;
	readonly desktopCellRects: readonly Readonly<LauncherDomRect>[];
	readonly dockCellRects: readonly Readonly<LauncherDomRect>[];
	readonly folder: Readonly<LauncherDomFolderLayout>;
}

export interface LauncherSemanticProjection {
	readonly snapshot: Readonly<LauncherSemanticSnapshot>;
	readonly layout: Readonly<LauncherDomLayout>;
}

function rectAround(
	center: Readonly<{ x: number; y: number }>,
	width: number,
	height: number,
): LauncherDomRect {
	return {
		x: center.x - width / 2,
		y: center.y - height / 2,
		width,
		height,
	};
}

/**
 * Projects the resolved Launcher slot geometry into a DOM presentation model.
 * Every coordinate comes from the same `DesktopLayout` consumed by Pixi; this
 * adapter introduces no independent visual constants and never samples a
 * transitional WebGL transform.
 */
export function createLauncherDomLayout(
	layout: Readonly<DesktopLayout>,
	dockItemCount: number,
	transform: Readonly<ViewportTransform>,
): LauncherDomLayout {
	const desktopCellRects = Array.from({ length: layout.mode.capacity }, (_, slotIndex) =>
		rectAround(cellCenter(layout, slotIndex), layout.cellWidth, layout.cellHeight),
	);
	const dock = dockGeometry(dockItemCount, undefined, layout.viewport.width);
	const dockCellRects = Array.from({ length: dockItemCount }, (_, slotIndex) => ({
		x: dock.left + dock.spacing * slotIndex,
		y: layout.dockTop,
		width: dock.spacing,
		height: layout.dockHeight,
	}));
	const folderCellWidth = layout.folder.pageClip.width / layout.folder.gridColumns;
	const folderCellHeight = layout.folder.pageClip.height / layout.folder.gridRows;
	const folderCellRects = Array.from(
		{ length: layout.folder.gridColumns * layout.folder.gridRows },
		(_, slotIndex) => {
			const center = folderCellCenter(slotIndex, layout.folder);
			return rectAround(
				{
					x: center.x - layout.folder.pageClip.x,
					y: center.y - layout.folder.pageClip.y,
				},
				folderCellWidth,
				folderCellHeight,
			);
		},
	);

	return {
		viewport: { ...layout.viewport },
		transform: { ...transform },
		desktopCellRects,
		dockCellRects,
		folder: {
			clip: { ...layout.folder.pageClip },
			pageStride: layout.folder.pageStride,
			cellRects: folderCellRects,
		},
	};
}

export function createLauncherSemanticProjection(
	snapshot: Readonly<LauncherSemanticSnapshot>,
	layout: Readonly<DesktopLayout>,
	transform: Readonly<ViewportTransform>,
): LauncherSemanticProjection {
	return {
		snapshot,
		layout: createLauncherDomLayout(layout, snapshot.dock.length, transform),
	};
}
