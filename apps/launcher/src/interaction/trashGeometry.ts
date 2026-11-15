import { DESIGN_HEIGHT, DESIGN_WIDTH, type TrashGeometry } from "../layout/design";

/**
 * Source: `assets/layout/portrait/2340x1080/MODE_9/layout.xml`.
 * The original `DockHelperUtils` (`view/g.java`) adds
 * `Constants.navigation_bar_height` back to the Dock-local trash coordinate,
 * so these positions remain anchored to the complete physical window rather
 * than the content/Dock bottom when a navigation inset exists.
 */
export function trashVerticalTrack(
	geometry: Readonly<TrashGeometry>,
	viewportBottom: number = DESIGN_HEIGHT,
) {
	const hiddenY = viewportBottom + geometry.height / 2;
	const displayY = hiddenY - geometry.displayHeight;
	return {
		hiddenY,
		displayY,
		floatY: displayY - geometry.floatUpHeight,
	};
}

export function isPointInTrashReaction(
	point: Readonly<{ x: number; y: number }>,
	trashCenterX: number,
	geometry: Readonly<TrashGeometry>,
	viewportBottom: number = DESIGN_HEIGHT,
	viewportWidth: number = DESIGN_WIDTH,
) {
	const halfWidth = geometry.reactionWidth / 2;
	return (
		point.x >= Math.max(0, trashCenterX - halfWidth) &&
		point.x <= Math.min(viewportWidth, trashCenterX + halfWidth) &&
		point.y >= viewportBottom - geometry.reactionHeight
	);
}
