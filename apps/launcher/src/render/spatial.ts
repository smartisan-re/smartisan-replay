import type { Container } from "pixi.js";
import {
	LAUNCHER_CAMERA,
	projectPoint,
	type PerspectiveCamera,
	type SpatialNode,
} from "../layout/spatial";

export * from "../layout/spatial";

/** Applies a pure spatial pose to a Pixi container on the affine path. */
export function applySpatialNode(
	container: Container,
	node: Readonly<SpatialNode>,
	camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
) {
	if (Math.abs(node.rotation.x) > Number.EPSILON || Math.abs(node.rotation.y) > Number.EPSILON) {
		throw new RangeError("X/Y rotation requires a projective page renderer");
	}
	const projected = projectPoint(node.position, camera);
	container.position.set(projected.x, projected.y);
	container.scale.set(node.scale * projected.scale);
	container.rotation = node.rotation.z;
}

/**
 * Projects a full-screen-coordinate scene plane around the original camera
 * axis without changing its children from absolute Launcher coordinates.
 * Used by original root-level Z tracks such as Dock, status/navigation bars
 * and background (`UnlockAnimationXML.c.b/d/e()`).
 */
export function applyViewportPlaneDepth(
	container: Container,
	z: number,
	camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
) {
	container.pivot.set(camera.center.x, camera.center.y);
	applySpatialNode(
		container,
		{
			position: { x: camera.center.x, y: camera.center.y, z },
			rotation: { x: 0, y: 0, z: 0 },
			scale: 1,
		},
		camera,
	);
}

/**
 * Projects a child depth relative to an already projected parent plane. This
 * keeps nested Cell/unlock transforms from applying the camera twice.
 */
export function applyRelativeDepth(
	container: Container,
	worldPoint: Readonly<{ x: number; y: number }>,
	parentZ: number,
	localZ: number,
	localScale = 1,
	camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
) {
	const parentPoint = projectPoint({ ...worldPoint, z: parentZ }, camera);
	const childPoint = projectPoint({ ...worldPoint, z: parentZ + localZ }, camera);
	container.position.set(
		(childPoint.x - parentPoint.x) / parentPoint.scale,
		(childPoint.y - parentPoint.y) / parentPoint.scale,
	);
	container.scale.set((localScale * childPoint.scale) / parentPoint.scale);
}
