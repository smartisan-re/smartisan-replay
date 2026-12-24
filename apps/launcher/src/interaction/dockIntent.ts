import { dockGeometry, type DesktopLayout, type DockTrashPlacement } from "../layout/design";
import { distanceBetween, type Point } from "./grid";

// Intentional Web correction, not an original Launcher parameter: keep a Dock
// long press from immediately resolving to the first target slot.
export const DOCK_REORDER_SLOP = 72;

export interface DockIntentInput {
	layout: Readonly<DesktopLayout>;
	dragCenter: Point;
	pointer: Point;
	pointerStart: Point;
	targetCount: number;
	trashPlacement: DockTrashPlacement;
	sourceDockIndex?: number;
}

export interface DockDropArea {
	left: number;
	right: number;
	top: number;
	bottom: number;
	spacing: number;
}

export function dockDropArea(
	layout: Readonly<DesktopLayout>,
	targetCount: number,
	trashPlacement: DockTrashPlacement,
): DockDropArea | undefined {
	if (targetCount <= 0) return undefined;
	const geometry = dockGeometry(targetCount, trashPlacement, layout.viewport.width);
	return {
		left: geometry.left,
		right: geometry.right,
		top: layout.dockTop,
		bottom: layout.dockBottom,
		spacing: geometry.spacing,
	};
}

export function dockTargetCount(
	dockItemCount: number,
	dockCapacity: number,
	sourceDockIndex: number | undefined,
) {
	return sourceDockIndex === undefined ? Math.min(dockCapacity, dockItemCount + 1) : dockItemCount;
}

export function isPointInDockRegion(layout: Readonly<DesktopLayout>, point: Point) {
	return (
		point.x >= 0 &&
		point.x < layout.viewport.width &&
		point.y >= layout.dockTop &&
		point.y < layout.dockBottom
	);
}

/**
 * Resolves a dock slot from the dock's occupied cell area rather than from the
 * nearest moving icon. The original launcher relayouts this area when the
 * trash is shown, then divides it into equal cells.
 */
export function resolveDockDropIndex(input: DockIntentInput): number | undefined {
	const area = dockDropArea(input.layout, input.targetCount, input.trashPlacement);
	if (!area) return undefined;
	const { x, y } = input.dragCenter;
	if (x < area.left || x >= area.right || y < area.top || y >= area.bottom) return undefined;

	if (
		input.sourceDockIndex !== undefined &&
		distanceBetween(input.pointerStart, input.pointer) <= DOCK_REORDER_SLOP
	) {
		return input.sourceDockIndex;
	}

	const index = Math.floor((x - area.left) / area.spacing);
	return index >= 0 && index < input.targetCount ? index : undefined;
}
