import { dockGeometry, type DesktopLayout, type FolderOpenBounds } from "../layout/design";

export type FolderPhase = "opening" | "open" | "returning" | "closing";
export type FolderHitScope = "desktop" | "children" | "source" | "none";
export type FolderPointerScope = "desktop" | "folder-page" | "folder-overlay";

export interface FolderInputPolicy {
	hitScope: FolderHitScope;
}

const PAGE_POLICY: FolderInputPolicy = {
	hitScope: "desktop",
};

export function folderInputPolicy(phase: FolderPhase | undefined): FolderInputPolicy {
	if (phase === undefined) return PAGE_POLICY;
	if (phase === "closing") {
		return {
			hitScope: "source",
		};
	}
	return {
		hitScope: phase === "open" ? "children" : "none",
	};
}

export function folderPointerScope(
	phase: FolderPhase | undefined,
	insideFolder: boolean,
): FolderPointerScope {
	if (phase === undefined || phase === "closing") return "desktop";
	if (phase === "open" && insideFolder) return "folder-page";
	return "folder-overlay";
}

/** Tests the resolved stable open-folder input guard in design coordinates. */
export function isPointInOpenFolderInput(
	point: Readonly<{ x: number; y: number }>,
	bounds: Readonly<FolderOpenBounds>,
) {
	return (
		point.x >= bounds.x &&
		point.x < bounds.x + bounds.width &&
		point.y >= bounds.y &&
		point.y < bounds.y + bounds.height
	);
}

/**
 * Source: a closing folder remains hittable only through its source Cell. Page
 * Cells use the runtime `cell_height`; Dock Cells use `cell_height_dock`, which
 * is the complete Dock band in the recovered MODE_9 layout.
 */
export function isPointInClosingFolderSource(
	layout: Readonly<DesktopLayout>,
	point: Readonly<{ x: number; y: number }>,
	center: Readonly<{ x: number; y: number }>,
	originKind: "page" | "dock",
	dockItemCount: number,
) {
	const height = originKind === "dock" ? layout.dockHeight : layout.cellHeight;
	const width =
		originKind === "dock"
			? dockGeometry(dockItemCount, undefined, layout.viewport.width).spacing
			: layout.cellWidth;
	return Math.abs(point.x - center.x) <= width / 2 && Math.abs(point.y - center.y) <= height / 2;
}
