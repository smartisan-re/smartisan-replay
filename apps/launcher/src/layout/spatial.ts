import { DEFAULT_DESKTOP_LAYOUT } from "./design";

export interface Vec3 {
	x: number;
	y: number;
	z: number;
}

export interface PerspectiveCamera {
	center: Readonly<{ x: number; y: number }>;
	z: number;
	nearDistance: number;
	farDistance: number;
}

export interface SpatialNode {
	position: Vec3;
	scale: number;
	rotation: Vec3;
}

export interface ProjectedPoint {
	x: number;
	y: number;
	scale: number;
}

/** Default-profile alias for pure geometry tests; active views receive their resolved layout camera. */
export const LAUNCHER_CAMERA: PerspectiveCamera = DEFAULT_DESKTOP_LAYOUT.camera;

// Web painter-order adapter, not an original Launcher visual parameter.
// It only supplies stable submission order for projective surfaces and for
// shadows that remain in Pixi's 2D queue. Physical value-1 Cell surfaces use
// the real clip depth below; painter order cannot replace their depth test.
const PROJECTIVE_PAINTER_DEPTH_SCALE = 1_000_000;

export function projectivePainterOrderAtZ(worldZ: number, tieBreaker = 0) {
	return worldZ * PROJECTIVE_PAINTER_DEPTH_SCALE + tieBreaker;
}

/**
 * Maps Launcher world Z to the OpenGL normalized device depth used by SMEngine.
 *
 * Source: the recovered main camera (`z=3800`, near distance `2000`, far
 * distance `6000`) and the standard perspective projection used by the
 * original depth-tested render queue. This is a rendering-backend conversion,
 * not a visual tuning parameter.
 */
export function projectiveClipDepthAtZ(worldZ: number, camera = LAUNCHER_CAMERA) {
	const distance = Math.max(Number.EPSILON, camera.z - worldZ);
	return (
		(camera.farDistance + camera.nearDistance) / (camera.farDistance - camera.nearDistance) -
		(2 * camera.farDistance * camera.nearDistance) /
			((camera.farDistance - camera.nearDistance) * distance)
	);
}

export function createSpatialNode(position: Vec3): SpatialNode {
	return {
		position: { ...position },
		scale: 1,
		rotation: { x: 0, y: 0, z: 0 },
	};
}

export function perspectiveScaleAtZ(z: number, camera = LAUNCHER_CAMERA) {
	// The original near/far values describe visibility distances from the camera,
	// not world-Z clamps. Projection remains mathematically valid behind the far
	// plane and is required by folder transitions that shrink below 0.2×.
	const projectedZ = Math.min(camera.z - 0.001, z);
	return camera.z / (camera.z - projectedZ);
}

export function depthForPerspectiveScale(scale: number, camera = LAUNCHER_CAMERA) {
	if (!(scale > 0)) throw new RangeError("Perspective scale must be greater than zero");
	return camera.z * (1 - 1 / scale);
}

export function projectPoint(point: Vec3, camera = LAUNCHER_CAMERA): ProjectedPoint {
	const scale = perspectiveScaleAtZ(point.z, camera);
	return {
		x: camera.center.x + (point.x - camera.center.x) * scale,
		y: camera.center.y + (point.y - camera.center.y) * scale,
		scale,
	};
}

export function unprojectPoint(
	point: Readonly<{ x: number; y: number }>,
	z: number,
	camera = LAUNCHER_CAMERA,
): Vec3 {
	const scale = perspectiveScaleAtZ(z, camera);
	return {
		x: camera.center.x + (point.x - camera.center.x) / scale,
		y: camera.center.y + (point.y - camera.center.y) / scale,
		z,
	};
}

export function placeNodeAtScreenPoint(
	node: SpatialNode,
	point: Readonly<{ x: number; y: number }>,
	z: number,
	camera = LAUNCHER_CAMERA,
) {
	node.position = unprojectPoint(point, z, camera);
}

export interface ProjectedQuad {
	topLeft: ProjectedPoint;
	topRight: ProjectedPoint;
	bottomRight: ProjectedPoint;
	bottomLeft: ProjectedPoint;
}

/** Rotates a local vector with the Launcher X → Y → Z Euler convention. */
export function rotateVector(point: Readonly<Vec3>, rotation: Readonly<Vec3>): Vec3 {
	const cosX = Math.cos(rotation.x);
	const sinX = Math.sin(rotation.x);
	const cosY = Math.cos(rotation.y);
	const sinY = Math.sin(rotation.y);
	const cosZ = Math.cos(rotation.z);
	const sinZ = Math.sin(rotation.z);
	const aroundX = {
		x: point.x,
		y: point.y * cosX - point.z * sinX,
		z: point.y * sinX + point.z * cosX,
	};
	const aroundY = {
		x: aroundX.x * cosY + aroundX.z * sinY,
		y: aroundX.y,
		z: -aroundX.x * sinY + aroundX.z * cosY,
	};
	return {
		x: aroundY.x * cosZ - aroundY.y * sinZ,
		y: aroundY.x * sinZ + aroundY.y * cosZ,
		z: aroundY.z,
	};
}

/** Produces the four projected corners required by a projective page renderer. */
export function projectPlaneRegion(
	node: Readonly<SpatialNode>,
	regionCenter: Readonly<{ x: number; y: number }>,
	size: Readonly<{ width: number; height: number }>,
	camera = LAUNCHER_CAMERA,
): ProjectedQuad {
	const halfWidth = (size.width * node.scale) / 2;
	const halfHeight = (size.height * node.scale) / 2;
	const corner = (x: number, y: number) => {
		const rotated = rotateVector(
			{
				x: regionCenter.x * node.scale + x,
				y: regionCenter.y * node.scale + y,
				z: 0,
			},
			node.rotation,
		);
		return projectPoint(
			{
				x: node.position.x + rotated.x,
				y: node.position.y + rotated.y,
				z: node.position.z + rotated.z,
			},
			camera,
		);
	};
	return {
		topLeft: corner(-halfWidth, -halfHeight),
		topRight: corner(halfWidth, -halfHeight),
		bottomRight: corner(halfWidth, halfHeight),
		bottomLeft: corner(-halfWidth, halfHeight),
	};
}

/** Produces the projected corners of a plane centred on its SpatialNode. */
export function projectPlane(
	node: Readonly<SpatialNode>,
	size: Readonly<{ width: number; height: number }>,
	camera = LAUNCHER_CAMERA,
): ProjectedQuad {
	return projectPlaneRegion(node, { x: 0, y: 0 }, size, camera);
}

/** Smallest axis-aligned design-space rectangle containing a projected plane. */
export function projectedQuadBounds(quad: Readonly<ProjectedQuad>) {
	const points = [quad.topLeft, quad.topRight, quad.bottomRight, quad.bottomLeft];
	const left = Math.min(...points.map(({ x }) => x));
	const right = Math.max(...points.map(({ x }) => x));
	const top = Math.min(...points.map(({ y }) => y));
	const bottom = Math.max(...points.map(({ y }) => y));
	return { x: left, y: top, width: right - left, height: bottom - top };
}
