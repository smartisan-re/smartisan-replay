import {
	Container,
	Matrix,
	Mesh,
	MeshGeometry,
	Rectangle,
	RenderTexture,
	Shader,
	Texture,
	type WebGLRenderer,
} from "pixi.js";
import type { PageMotionSlot, PageMotionSlotBodyFrame } from "../animation/pageMotion";
import { DEFAULT_DESKTOP_LAYOUT, type LauncherViewportSize } from "../layout/design";
import { createProjectiveTextureShader, type ProjectiveSurfaceBounds } from "./projectiveSurface";
import {
	LAUNCHER_CAMERA,
	projectiveClipDepthAtZ,
	projectivePainterOrderAtZ,
	projectPoint,
	rotateVector,
	type PerspectiveCamera,
	type Vec3,
} from "./spatial";

// Source: `PageScrollAnimationRotateIcon.createMesh()` emits exactly four
// side quads (left/right/top/bottom), with no front/back polygons.
const BODY_INDICES = new Uint32Array([
	0, 1, 2, 2, 3, 0, 4, 5, 6, 6, 7, 4, 8, 9, 10, 10, 11, 8, 12, 13, 14, 14, 15, 12,
]);
const BODY_UVS = new Float32Array([
	0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1,
]);
const SHADOW_INDICES = new Uint32Array([0, 1, 2, 2, 3, 0, 4, 5, 6, 6, 7, 4]);
const SHADOW_SAMPLE_COUNT = 90;
const SHADOW_EXPANSION_X = 0.1;
const SHADOW_EXPANSION_Y = 0.1;
// Source: 3.7.5 `PageScrollAnimationRotateIcon.createAssistNodeBlur()` passes
// `30.0f, lp.cell_height` to `Utils.getUVOnScreen()` for every side face.
const BACKDROP_SIDE_SAMPLE_WIDTH = 30;
// Source: 8.5.3 `MaterialDef.v()` / `SimpleTextureWithDirLightMaterial`.
// Unlike the batch material used by the front/back Cell planes, the four-side
// assist mesh has no camera-depth term and uses the fixed +Z light direction.
const SIMPLE_LIGHT_AMBIENT = 0.4;
const SIMPLE_LIGHT_DIFFUSE = 0.6;

interface BodyFace {
	normal: Vec3;
	points: readonly [Vec3, Vec3, Vec3, Vec3];
}

interface RotateIconSlotSurface {
	slot: Readonly<PageMotionSlot>;
	texture: Texture;
	bodyGeometry: MeshGeometry;
	bodyShader: Shader;
	bodyMesh: Mesh<MeshGeometry, Shader>;
	shadowGeometry: MeshGeometry;
	shadowMesh: Mesh;
}

interface RotateIconCellCapture {
	readonly source: Container;
	readonly texture: RenderTexture;
	readonly transform: Matrix;
}

export type PageRotateIconBodyTextureSource =
	| Readonly<{ kind: "cell-capture"; source: Container }>
	| Readonly<{ kind: "screen-backdrop"; texture: Texture }>;

/**
 * Converts the original 30px-wide design-space Gaussian UV window into the
 * physical frame of the resolved backdrop texture (including cropped or
 * downsampled outputs).
 */
export function rotateIconBackdropSampleFrame(
	textureFrame: Readonly<{ x: number; y: number; width: number; height: number }>,
	slot: Readonly<Pick<PageMotionSlot, "center" | "size">>,
	designSize: Readonly<LauncherViewportSize> = DEFAULT_DESKTOP_LAYOUT.viewport,
) {
	const scaleX = textureFrame.width / designSize.width;
	const scaleY = textureFrame.height / designSize.height;
	return new Rectangle(
		textureFrame.x + (slot.center.x - BACKDROP_SIDE_SAMPLE_WIDTH / 2) * scaleX,
		textureFrame.y + (slot.center.y - slot.size.height / 2) * scaleY,
		BACKDROP_SIDE_SAMPLE_WIDTH * scaleX,
		slot.size.height * scaleY,
	);
}

function originalSimpleDirectionalBrightness(normalZ: number) {
	return Math.min(
		1,
		Math.max(0, SIMPLE_LIGHT_AMBIENT + SIMPLE_LIGHT_DIFFUSE * Math.max(0, normalZ)),
	);
}

export interface RotateIconBodyGeometry {
	positions: Float32Array;
	brightness: Float32Array;
	clipDepth: Float32Array;
}

export interface RotateIconShadowGeometry {
	positions: Float32Array;
	uvs: Float32Array;
}

/** Original shadow plane at world Z `-cellWidth`, in the shared Pixi depth order. */
export function rotateIconShadowRenderOrder(cellWidth: number) {
	return projectivePainterOrderAtZ(-cellWidth, -0.5);
}

function bodyFaces(width: number, height: number, depth: number): readonly BodyFace[] {
	const x = width / 2;
	const y = height / 2;
	const z = depth / 2;
	return [
		{
			normal: { x: -1, y: 0, z: 0 },
			points: [
				{ x: -x, y: -y, z: -z },
				{ x: -x, y: -y, z },
				{ x: -x, y: y, z },
				{ x: -x, y: y, z: -z },
			],
		},
		{
			normal: { x: 1, y: 0, z: 0 },
			points: [
				{ x, y: -y, z },
				{ x, y: -y, z: -z },
				{ x, y, z: -z },
				{ x, y, z },
			],
		},
		{
			normal: { x: 0, y: -1, z: 0 },
			points: [
				{ x: -x, y: -y, z },
				{ x: -x, y: -y, z: -z },
				{ x, y: -y, z: -z },
				{ x, y: -y, z },
			],
		},
		{
			normal: { x: 0, y: 1, z: 0 },
			points: [
				{ x: -x, y, z: -z },
				{ x: -x, y, z },
				{ x, y, z },
				{ x, y, z: -z },
			],
		},
	];
}

function worldPoint(local: Readonly<Vec3>, frame: Readonly<PageMotionSlotBodyFrame>) {
	const scaled = {
		x: local.x * frame.pose.scale,
		y: local.y * frame.pose.scale,
		z: local.z * frame.pose.scale,
	};
	const rotated = rotateVector(scaled, frame.pose.rotation);
	return {
		x: frame.pose.position.x + rotated.x,
		y: frame.pose.position.y + rotated.y,
		z: frame.pose.position.z + rotated.z,
	};
}

/** CPU projection of the original four-sided 30px assist mesh. */
export function rotateIconBodyGeometry(
	frame: Readonly<PageMotionSlotBodyFrame>,
	camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
): RotateIconBodyGeometry {
	const positions = new Float32Array(32);
	const brightness = new Float32Array(16);
	const clipDepth = new Float32Array(16);
	for (const [faceIndex, face] of bodyFaces(
		frame.size.width,
		frame.size.height,
		frame.size.depth,
	).entries()) {
		const world = face.points.map((point) => worldPoint(point, frame));
		const center = world.reduce(
			(sum, point) => ({ x: sum.x + point.x / 4, y: sum.y + point.y / 4, z: sum.z + point.z / 4 }),
			{ x: 0, y: 0, z: 0 },
		);
		const normal = rotateVector(face.normal, frame.pose.rotation);
		const frontFacing =
			normal.x * (camera.center.x - center.x) +
				normal.y * (camera.center.y - center.y) +
				normal.z * (camera.z - center.z) >
			0;
		const first = projectPoint(world[0]!, camera);
		for (let pointIndex = 0; pointIndex < 4; pointIndex++) {
			const worldVertex = world[pointIndex]!;
			const projected = frontFacing ? projectPoint(worldVertex, camera) : first;
			const vertexIndex = faceIndex * 4 + pointIndex;
			positions[vertexIndex * 2] = projected.x;
			positions[vertexIndex * 2 + 1] = projected.y;
			brightness[vertexIndex] = originalSimpleDirectionalBrightness(normal.z);
			clipDepth[vertexIndex] = projectiveClipDepthAtZ(worldVertex.z, camera);
		}
	}
	return { positions, brightness, clipDepth };
}

function shadowExtremes(points: readonly [Vec3, Vec3, Vec3, Vec3]) {
	let minimum = points[0];
	let maximum = points[0];
	for (const point of points.slice(1)) {
		if (point.x < minimum.x) minimum = point;
		if (point.x > maximum.x) maximum = point;
	}
	return {
		minimum,
		middle: {
			x: (minimum.x + maximum.x) / 2,
			y: (minimum.y + maximum.y) / 2,
			z: 0,
		},
		maximum,
	};
}

/** Exact 90-sample silhouette port of `PageScrollShadowRotateIcon.createMesh()`. */
export function rotateIconShadowGeometry(
	frame: Readonly<PageMotionSlotBodyFrame>,
	camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
): RotateIconShadowGeometry {
	const angle = (frame.shadow.sampleIndex * Math.PI) / SHADOW_SAMPLE_COUNT;
	const halfWidth = (frame.size.width * Math.cos(angle)) / 2;
	const halfDepth = (frame.size.width * Math.sin(angle)) / 2;
	const depthX = (frame.size.depth / 2) * Math.sin(angle);
	const depthZ = (frame.size.depth / 2) * Math.cos(angle);
	const edge = (y: number) => {
		const project = (x: number, z: number): Vec3 => {
			const point = projectPoint({ x: frame.pose.position.x + x, y, z }, camera);
			return { x: point.x, y: point.y, z: 0 };
		};
		return shadowExtremes([
			project(-halfWidth + depthX, halfDepth + depthZ),
			project(halfWidth + depthX, -halfDepth + depthZ),
			project(-halfWidth - depthX, halfDepth - depthZ),
			project(halfWidth - depthX, -halfDepth - depthZ),
		]);
	};
	const top = edge(frame.pose.position.y - frame.size.height / 2);
	const bottom = edge(frame.pose.position.y + frame.size.height / 2);
	const expansionX = frame.size.width * SHADOW_EXPANSION_X;
	const expansionY = frame.size.height * SHADOW_EXPANSION_Y;
	const textureSplit = (top.maximum.x - top.minimum.x + expansionX * 2) / (frame.size.width * 2);
	return {
		positions: new Float32Array([
			top.minimum.x - expansionX,
			top.minimum.y - expansionY,
			top.middle.x,
			top.middle.y - expansionY,
			bottom.middle.x,
			bottom.middle.y + expansionY,
			bottom.minimum.x - expansionX,
			bottom.minimum.y + expansionY,
			top.middle.x,
			top.middle.y - expansionY,
			top.maximum.x + expansionX,
			top.maximum.y - expansionY,
			bottom.maximum.x + expansionX,
			bottom.maximum.y + expansionY,
			bottom.middle.x,
			bottom.middle.y + expansionY,
		]),
		uvs: new Float32Array([
			0,
			0,
			textureSplit,
			0,
			textureSplit,
			1,
			0,
			1,
			1 - textureSplit,
			0,
			1,
			0,
			1,
			1,
			1 - textureSplit,
			1,
		]),
	};
}

/** Owns value-1-only side bodies, their resolved material source and silhouettes. */
export class PageRotateIconSurfaceRenderer {
	private readonly cellCapture: RotateIconCellCapture | undefined;
	private cellCaptureReady = false;
	private readonly surfaces: RotateIconSlotSurface[];

	constructor(
		bodyTextureSource: Readonly<PageRotateIconBodyTextureSource>,
		bodyLayer: Container,
		shadowLayer: Container,
		bounds: Readonly<ProjectiveSurfaceBounds>,
		slots: readonly PageMotionSlot[],
		shadowTexture: Texture,
		resolution: number,
		designSize: Readonly<LauncherViewportSize> = DEFAULT_DESKTOP_LAYOUT.viewport,
	) {
		const capture =
			bodyTextureSource.kind === "cell-capture"
				? {
						source: bodyTextureSource.source,
						texture: RenderTexture.create({
							width: bounds.width,
							height: bounds.height,
							resolution,
						}),
						transform: new Matrix(1, 0, 0, 1, -bounds.x, -bounds.y),
					}
				: undefined;
		this.cellCapture = capture;
		const bodyTexture =
			bodyTextureSource.kind === "cell-capture" ? capture!.texture : bodyTextureSource.texture;
		const surfaces: RotateIconSlotSurface[] = [];
		try {
			for (const slot of slots) {
				let texture: Texture | undefined;
				let bodyGeometry: MeshGeometry | undefined;
				let bodyShader: Shader | undefined;
				let bodyMesh: Mesh<MeshGeometry, Shader> | undefined;
				let shadowGeometry: MeshGeometry | undefined;
				let shadowMesh: Mesh | undefined;
				try {
					texture = new Texture({
						source: bodyTexture.source,
						frame:
							bodyTextureSource.kind === "screen-backdrop"
								? rotateIconBackdropSampleFrame(bodyTexture.frame, slot, designSize)
								: new Rectangle(
										slot.center.x - slot.size.width / 2 - bounds.x,
										slot.center.y - slot.size.height / 2 - bounds.y,
										slot.size.width,
										slot.size.height,
									),
					});
					bodyGeometry = new MeshGeometry({
						positions: new Float32Array(32),
						uvs: BODY_UVS,
						indices: BODY_INDICES,
					});
					bodyGeometry.addAttribute("aBrightness", new Float32Array(16).fill(1));
					bodyGeometry.addAttribute("aClipDepth", new Float32Array(16));
					bodyShader = createProjectiveTextureShader(texture);
					const createdBodyMesh = new Mesh({ geometry: bodyGeometry, shader: bodyShader });
					// Source: createAssistNode()/createAssistNodeBlur() use render queue 1,
					// enable depth testing and disable blending for every four-side body.
					createdBodyMesh.state.depthTest = true;
					createdBodyMesh.state.depthMask = true;
					createdBodyMesh.state.blendMode = "none";
					createdBodyMesh.visible = false;
					bodyMesh = createdBodyMesh;
					shadowGeometry = new MeshGeometry({
						positions: new Float32Array(16),
						uvs: new Float32Array(16),
						indices: SHADOW_INDICES,
					});
					const createdShadowMesh = new Mesh({
						geometry: shadowGeometry,
						texture: shadowTexture,
					});
					createdShadowMesh.visible = false;
					shadowMesh = createdShadowMesh;
					shadowLayer.addChild(createdShadowMesh);
					bodyLayer.addChild(createdBodyMesh);
					surfaces.push({
						slot,
						texture,
						bodyGeometry,
						bodyShader,
						bodyMesh: createdBodyMesh,
						shadowGeometry,
						shadowMesh: createdShadowMesh,
					});
				} catch (error) {
					shadowMesh?.destroy();
					shadowGeometry?.destroy(true);
					bodyMesh?.destroy();
					bodyShader?.destroy();
					bodyGeometry?.destroy(true);
					texture?.destroy(false);
					throw error;
				}
			}
		} catch (error) {
			for (const surface of surfaces) this.destroySurface(surface);
			capture?.texture.destroy(true);
			throw error;
		}
		this.surfaces = surfaces;
	}

	preflight(frames: readonly PageMotionSlotBodyFrame[]) {
		const bySlot = new Map(frames.map((frame) => [frame.slotIndex, frame]));
		if (frames.length !== this.surfaces.length || bySlot.size !== this.surfaces.length) {
			throw new RangeError("Rotate-icon bodies must describe every physical slot");
		}
		for (const { slot } of this.surfaces) {
			const frame = bySlot.get(slot.slotIndex);
			if (
				!frame ||
				frame.kind !== "rotate-icon-cuboid" ||
				frame.size.width !== slot.size.width ||
				frame.size.height !== slot.size.height ||
				frame.size.depth !== 30 ||
				!Number.isInteger(frame.shadow.sampleIndex) ||
				frame.shadow.sampleIndex < 0 ||
				frame.shadow.sampleIndex >= SHADOW_SAMPLE_COUNT ||
				!Number.isFinite(frame.shadow.alpha)
			) {
				throw new RangeError(`Invalid rotate-icon body ${slot.slotIndex}`);
			}
		}
	}

	capture(renderer: WebGLRenderer) {
		const capture = this.cellCapture;
		if (!capture || this.cellCaptureReady) return;
		renderer.render({
			container: capture.source,
			target: capture.texture,
			transform: capture.transform,
			clear: true,
		});
		// The ordinary branch resolves one stable vacancy-brick material for the
		// complete value-1 session. A failed render remains retryable; returning to
		// affine destroys this owner, so the next session captures its new theme/mode.
		this.cellCaptureReady = true;
	}

	present(
		frames: readonly PageMotionSlotBodyFrame[],
		camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
	) {
		this.preflight(frames);
		const bySlot = new Map(frames.map((frame) => [frame.slotIndex, frame]));
		for (const surface of this.surfaces) {
			const frame = bySlot.get(surface.slot.slotIndex)!;
			const body = rotateIconBodyGeometry(frame, camera);
			surface.bodyGeometry.positions = body.positions;
			const brightness = surface.bodyGeometry.getBuffer("aBrightness");
			brightness.data = body.brightness;
			brightness.update();
			const clipDepth = surface.bodyGeometry.getBuffer("aClipDepth");
			clipDepth.data = body.clipDepth;
			clipDepth.update();
			surface.bodyMesh.visible = frame.visible;
			surface.bodyMesh.alpha = frame.alpha;
			surface.bodyMesh.zIndex = frame.renderOrder;

			const shadow = rotateIconShadowGeometry(frame, camera);
			surface.shadowGeometry.positions = shadow.positions;
			surface.shadowGeometry.uvs = shadow.uvs;
			// Source: the original shadow mesh is stored at world Z `-cellWidth`.
			surface.shadowMesh.zIndex = rotateIconShadowRenderOrder(surface.slot.size.width);
			surface.shadowMesh.alpha = frame.shadow.alpha;
			surface.shadowMesh.visible = true;
		}
	}

	hide() {
		for (const { bodyMesh, shadowMesh } of this.surfaces) {
			bodyMesh.visible = false;
			shadowMesh.visible = false;
		}
	}

	destroy() {
		for (const surface of this.surfaces) this.destroySurface(surface);
		this.surfaces.length = 0;
		this.cellCapture?.texture.destroy(true);
	}

	private destroySurface(surface: Readonly<RotateIconSlotSurface>) {
		surface.shadowMesh.destroy();
		surface.shadowGeometry.destroy(true);
		surface.bodyMesh.destroy();
		surface.bodyShader.destroy();
		surface.bodyGeometry.destroy(true);
		surface.texture.destroy(false);
	}
}
