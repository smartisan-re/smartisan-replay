export interface AppLaunchViewport {
	readonly width: number;
	readonly height: number;
}

export interface AppLaunchSourceRect {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

export interface AppLaunchPoint3D {
	readonly x: number;
	readonly y: number;
	readonly z: number;
}

export type AppLaunchFaceId = "front" | "back" | "left" | "right" | "top" | "bottom";

export interface AppLaunchMotionSample {
	readonly progress: number;
	readonly center: AppLaunchPoint3D;
	readonly rotationY: number;
	readonly scaleY: number;
	/**
	 * Source: 3.7.5 `FlipDecor.prepareSurfaceLocked()` applies this once to
	 * the complete `STAIconCellSurface`. It is a compositor handoff value, not
	 * an opacity to multiply into the prism's individual material faces.
	 */
	readonly compositeSurfaceAlpha: number;
	readonly dimAlpha: number;
}

export interface AppLaunchFaceSample {
	readonly id: AppLaunchFaceId;
	readonly corners: readonly [
		Readonly<{ x: number; y: number }>,
		Readonly<{ x: number; y: number }>,
		Readonly<{ x: number; y: number }>,
		Readonly<{ x: number; y: number }>,
	];
	/** OpenGL NDC depth for the same four vertices, consumed by one prism draw. */
	readonly clipDepths: readonly [number, number, number, number];
	/** Positive homogeneous W preserving the original perspective texture interpolation. */
	readonly clipWs: readonly [number, number, number, number];
}

/**
 * Source: 3.7.5 WindowManager `SmartisanFlipAnimation.DURATION` at the default
 * system transition-animation scale of 1. The original multiplies this value
 * by `mTransitionAnimationScale`; the Web host uses 300ms as its default while
 * allowing an explicit host duration to stretch the same normalized tracks.
 */
export const ORIGINAL_APP_LAUNCH_DURATION_MS = 300;

/**
 * Source: 3.7.5 WindowManager `SmartisanFlipAnimation.sCubeNear/Far`.
 * The icon Cell occupies +40 and the application surface occupies -40.
 */
export const ORIGINAL_APP_LAUNCH_HALF_DEPTH = 40;

const ORIGINAL_ROTATION_DURATION_FRACTION = 0.99;
const ORIGINAL_SCALE_DURATION_FRACTION = 0.95;
const ORIGINAL_SCALE_DELAY_FRACTION = 0.02;
const ORIGINAL_TRANSLATION_DURATION_FRACTION = 0.95;

function finitePositive(value: number, name: string) {
	if (!Number.isFinite(value) || value <= 0) {
		throw new RangeError(`${name} must be a finite positive number`);
	}
	return value;
}

function unitProgress(value: number) {
	if (!Number.isFinite(value) || value < 0 || value > 1) {
		throw new RangeError("App-launch motion progress must be a finite number in [0, 1]");
	}
	return value;
}

function cubicInOut(value: number) {
	return value < 0.5 ? 4 * value ** 3 : 1 - (-2 * value + 2) ** 3 / 2;
}

function channelProgress(progress: number, durationFraction: number, delayFraction = 0) {
	const local = Math.max(0, Math.min(1, (progress - delayFraction) / durationFraction));
	return cubicInOut(local);
}

function lerp(from: number, to: number, progress: number) {
	return from + (to - from) * progress;
}

function validateGeometry(
	viewport: Readonly<AppLaunchViewport>,
	source: Readonly<AppLaunchSourceRect>,
) {
	finitePositive(viewport.width, "App-launch viewport width");
	finitePositive(viewport.height, "App-launch viewport height");
	finitePositive(source.width, "App-launch source width");
	finitePositive(source.height, "App-launch source height");
	if (!Number.isFinite(source.x) || !Number.isFinite(source.y)) {
		throw new RangeError("App-launch source position must be finite");
	}
}

/**
 * Formula-equivalent Web-coordinate port of 3.7.5
 * `SmartisanFlipAnimation.initAnimation()`.
 *
 * Android's custom SurfaceControl shader describes its plane around a
 * different local origin. This sampler expresses the same endpoint geometry
 * around the viewport centre: the +40 front face projects exactly onto the
 * clicked Cell at progress 0, while the rotated -40 app face projects exactly
 * onto the viewport at progress 1. Channel durations, delay, easing, depth and
 * Y-only scaling remain the recovered values.
 */
export function sampleOriginalAppLaunchMotion(
	progress: number,
	source: Readonly<AppLaunchSourceRect>,
	viewport: Readonly<AppLaunchViewport>,
): AppLaunchMotionSample {
	const value = unitProgress(progress);
	validateGeometry(viewport, source);
	const halfDepth = ORIGINAL_APP_LAUNCH_HALF_DEPTH;
	const viewportCenterX = viewport.width / 2;
	const viewportCenterY = viewport.height / 2;
	const sourceCenterX = source.x + source.width / 2;
	const sourceCenterY = source.y + source.height / 2;
	const scaleWidth = viewport.width / source.width;
	const sourceScaleY = (source.height * scaleWidth) / viewport.height;
	const sourceCenterWorldX = viewportCenterX + (sourceCenterX - viewportCenterX) * scaleWidth;
	const sourceCenterWorldY = viewportCenterY + (sourceCenterY - viewportCenterY) * scaleWidth;
	const sourceModelZ = viewport.height * (1 - scaleWidth) - halfDepth;
	const translation = channelProgress(value, ORIGINAL_TRANSLATION_DURATION_FRACTION);
	const scale = channelProgress(
		value,
		ORIGINAL_SCALE_DURATION_FRACTION,
		ORIGINAL_SCALE_DELAY_FRACTION,
	);
	const rotation = channelProgress(value, ORIGINAL_ROTATION_DURATION_FRACTION);
	const alpha = cubicInOut(value);

	return {
		progress: value,
		center: {
			x: lerp(sourceCenterWorldX, viewportCenterX, translation),
			y: lerp(sourceCenterWorldY, viewportCenterY, translation),
			z: lerp(sourceModelZ, -halfDepth, translation),
		},
		rotationY: Math.PI * rotation,
		scaleY: lerp(sourceScaleY, 1, scale),
		// Source: 3.7.5 `initAnimation()` always tweens the complete proprietary
		// icon Surface Alpha from 1 to 0 in local run time, while `setReverse()`
		// rewinds the same TweenManager. This Web session keeps that single
		// reversible compositor handoff for the background compensation patch.
		// The Web prism co-renders the Cell front and application back in one draw,
		// so multiplying this value into its faces would expose a fade that the
		// original overlapping Surface composition does not visibly reveal.
		compositeSurfaceAlpha: 1 - alpha,
		dimAlpha: alpha,
	};
}

function rotateY(point: Readonly<AppLaunchPoint3D>, angle: number): AppLaunchPoint3D {
	const cosine = Math.cos(angle);
	const sine = Math.sin(angle);
	return {
		x: point.x * cosine + point.z * sine,
		y: point.y,
		z: -point.x * sine + point.z * cosine,
	};
}

function worldPoint(
	point: Readonly<AppLaunchPoint3D>,
	sample: Readonly<AppLaunchMotionSample>,
): AppLaunchPoint3D {
	const rotated = rotateY({ ...point, y: point.y * sample.scaleY }, sample.rotationY);
	return {
		x: sample.center.x + rotated.x,
		y: sample.center.y + rotated.y,
		z: sample.center.z + rotated.z,
	};
}

function projectPoint(point: Readonly<AppLaunchPoint3D>, viewport: Readonly<AppLaunchViewport>) {
	// Source: `initViewAndProjection()` uses eyeZ=screenHeight, near=1 and a
	// symmetric frustum whose screen-space equivalent is this perspective map.
	const cameraZ = viewport.height;
	const scale = cameraZ / (cameraZ - point.z);
	return {
		x: viewport.width / 2 + (point.x - viewport.width / 2) * scale,
		y: viewport.height / 2 + (point.y - viewport.height / 2) * scale,
	};
}

function projectClipDepth(
	point: Readonly<AppLaunchPoint3D>,
	viewport: Readonly<AppLaunchViewport>,
) {
	// Source: `initViewAndProjection()` uses near=1 and far=20*screenHeight.
	// This is only the WebGL depth-buffer encoding of the recovered world Z.
	const nearDistance = 1;
	const farDistance = 20 * viewport.height;
	const distance = viewport.height - point.z;
	return (
		(farDistance + nearDistance) / (farDistance - nearDistance) -
		(2 * farDistance * nearDistance) / ((farDistance - nearDistance) * distance)
	);
}

function projectClipW(point: Readonly<AppLaunchPoint3D>, viewport: Readonly<AppLaunchViewport>) {
	// Standard projection W is the eye-space distance. Normalizing by camera Z
	// keeps values compact without changing their interpolation ratios.
	return (viewport.height - point.z) / viewport.height;
}

interface FaceDefinition {
	id: AppLaunchFaceId;
	points: readonly [AppLaunchPoint3D, AppLaunchPoint3D, AppLaunchPoint3D, AppLaunchPoint3D];
}

function appLaunchFaceDepths(rotationY: number) {
	const near = ORIGINAL_APP_LAUNCH_HALF_DEPTH;
	const far = -ORIGINAL_APP_LAUNCH_HALF_DEPTH;
	const sideExposure = Math.abs(Math.sin(rotationY));
	// Source boundary: 3.7.5 supplies +40/-40 as the two maximum cube planes,
	// and IconCellShoter supplies all four side strips. LayerSTAIconCell's native
	// clipping/shader implementation is stripped from the ROM. Original-video
	// observation shows no already-extruded edge while the Cell or app plane is
	// face-on. Preserve the active plane exactly and continuously unfold only the
	// hidden plane toward the opposite ±40 limit; this is the Web silhouette
	// equivalent and introduces neither a timing threshold nor material alpha.
	return Math.cos(rotationY) >= 0
		? { front: near, back: lerp(near, far, sideExposure) }
		: { front: lerp(far, near, sideExposure), back: far };
}

function faceDefinitions(
	viewport: Readonly<AppLaunchViewport>,
	rotationY: number,
): readonly FaceDefinition[] {
	const x = viewport.width / 2;
	const y = viewport.height / 2;
	const depth = appLaunchFaceDepths(rotationY);
	return [
		{
			id: "front",
			points: [
				{ x: -x, y: -y, z: depth.front },
				{ x, y: -y, z: depth.front },
				{ x, y, z: depth.front },
				{ x: -x, y, z: depth.front },
			],
		},
		{
			id: "back",
			// Reverse local X so the application surface is upright, not mirrored,
			// after the complete 180-degree turn.
			points: [
				{ x, y: -y, z: depth.back },
				{ x: -x, y: -y, z: depth.back },
				{ x: -x, y, z: depth.back },
				{ x, y, z: depth.back },
			],
		},
		{
			id: "left",
			points: [
				{ x: -x, y: -y, z: depth.back },
				{ x: -x, y: -y, z: depth.front },
				{ x: -x, y, z: depth.front },
				{ x: -x, y, z: depth.back },
			],
		},
		{
			id: "right",
			points: [
				{ x, y: -y, z: depth.front },
				{ x, y: -y, z: depth.back },
				{ x, y, z: depth.back },
				{ x, y, z: depth.front },
			],
		},
		{
			id: "top",
			points: [
				{ x: -x, y: -y, z: depth.back },
				{ x, y: -y, z: depth.back },
				{ x, y: -y, z: depth.front },
				{ x: -x, y: -y, z: depth.front },
			],
		},
		{
			id: "bottom",
			points: [
				{ x: -x, y, z: depth.front },
				{ x, y, z: depth.front },
				{ x, y, z: depth.back },
				{ x: -x, y, z: depth.back },
			],
		},
	];
}

/** Projects all six physical faces for the WebGL adapter. */
export function originalAppLaunchFaces(
	sample: Readonly<AppLaunchMotionSample>,
	viewport: Readonly<AppLaunchViewport>,
): readonly AppLaunchFaceSample[] {
	finitePositive(viewport.width, "App-launch viewport width");
	finitePositive(viewport.height, "App-launch viewport height");
	return faceDefinitions(viewport, sample.rotationY).map((face) => {
		const world = face.points.map((point) => worldPoint(point, sample)) as [
			AppLaunchPoint3D,
			AppLaunchPoint3D,
			AppLaunchPoint3D,
			AppLaunchPoint3D,
		];
		const [topLeft, topRight, bottomRight, bottomLeft] = world;
		return {
			id: face.id,
			corners: [
				projectPoint(topLeft, viewport),
				projectPoint(topRight, viewport),
				projectPoint(bottomRight, viewport),
				projectPoint(bottomLeft, viewport),
			],
			clipDepths: [
				projectClipDepth(topLeft, viewport),
				projectClipDepth(topRight, viewport),
				projectClipDepth(bottomRight, viewport),
				projectClipDepth(bottomLeft, viewport),
			],
			clipWs: [
				projectClipW(topLeft, viewport),
				projectClipW(topRight, viewport),
				projectClipW(bottomRight, viewport),
				projectClipW(bottomLeft, viewport),
			],
		};
	});
}
