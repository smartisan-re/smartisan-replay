import {
	Container,
	GlProgram,
	Graphics,
	Matrix,
	PerspectiveMesh,
	Rectangle,
	RenderTexture,
	Shader,
	Texture,
	UniformGroup,
	type WebGLRenderer,
} from "pixi.js";
import type {
	PageMotionPageFrame,
	PageMotionSlot,
	PageMotionSurfaceLighting,
} from "../animation/pageMotion";
import { DEFAULT_DESKTOP_LAYOUT, type LauncherViewportSize } from "../layout/design";
import type { ThemeSurfaceCoverage } from "../theme/contract";
import {
	LAUNCHER_CAMERA,
	projectiveClipDepthAtZ,
	projectPlane,
	rotateVector,
	type PerspectiveCamera,
	type SpatialNode,
} from "./spatial";
import { backdropSurfaceSize } from "./themeSurface";

export interface ProjectiveSurfaceBounds {
	x: number;
	y: number;
	width: number;
	height: number;
}

export function projectiveBackdropMaskBounds(
	slot: Readonly<PageMotionSlot>,
	coverage: ThemeSurfaceCoverage,
) {
	const size = backdropSurfaceSize(slot.size.width, slot.size.height, coverage);
	return {
		x: slot.center.x - size.width / 2,
		y: slot.center.y - size.height / 2,
		...size,
	};
}

export function createProjectiveSlotMask(
	renderer: WebGLRenderer,
	bounds: Readonly<ProjectiveSurfaceBounds>,
	slots: readonly PageMotionSlot[],
	coverage: ThemeSurfaceCoverage,
	designRasterScale: number,
) {
	const texture = RenderTexture.create({
		width: bounds.width,
		height: bounds.height,
		resolution: designRasterScale,
	});
	const mask = new Graphics();
	let completed = false;
	try {
		for (const slot of slots) {
			const slotBounds = projectiveBackdropMaskBounds(slot, coverage);
			mask.rect(slotBounds.x, slotBounds.y, slotBounds.width, slotBounds.height).fill(0xffffff);
		}
		renderer.render({
			container: mask,
			target: texture,
			transform: new Matrix(1, 0, 0, 1, -bounds.x, -bounds.y),
			clear: true,
		});
		completed = true;
		return texture;
	} finally {
		mask.destroy();
		if (!completed) texture.destroy(true);
	}
}

interface ProjectiveMeshPresentation {
	pose: Readonly<SpatialNode>;
	visible: boolean;
	alpha: number;
	renderOrder: number;
	colorMultiplier?: number;
	surfaceLighting?: Readonly<PageMotionSurfaceLighting>;
}

type ProjectiveColorUniforms = UniformGroup<{
	uColorMultiplier: { type: "f32"; value: number };
}>;

type ProjectiveTextureShader = Shader & {
	texture: Texture;
	colorUniforms: ProjectiveColorUniforms;
};

interface ProjectiveSlotSurface {
	mesh: PerspectiveMesh;
	texture: Texture;
	maskTexture?: Texture;
}

interface ProjectivePageResources {
	texture: RenderTexture;
	pageMesh: PerspectiveMesh;
	slotSurfaces: Map<number, ProjectiveSlotSurface>;
	captureTransform: Matrix;
}

// Web implementation precision, not an original Launcher visual parameter.
// SMEngine sends a perspective plane to the GPU, whose rasterizer interpolates
// it continuously. Pixi's CPU-projected PerspectiveMesh approximates that plane
// with a grid, so this only controls approximation error and must not be exposed
// as a page-effect setting or described as recovered ROM behavior.
const PROJECTIVE_MESH_SEGMENTS = 12;

function createProjectiveMesh(texture: Texture) {
	const mesh = new PerspectiveMesh({
		texture,
		verticesX: PROJECTIVE_MESH_SEGMENTS,
		verticesY: PROJECTIVE_MESH_SEGMENTS,
	});
	// The custom projective shader always declares clip depth. It remains zero
	// for painter-only effects and is populated only for a physical depth-tested
	// assembly such as value 1. Allocate it with the transactional surface so a
	// later shader compilation failure cannot leave another orphaned buffer.
	mesh.geometry.addAttribute("aClipDepth", new Float32Array(mesh.geometry.uvs.length / 2));
	mesh.visible = false;
	return mesh;
}

function destroyProjectiveMesh(mesh: PerspectiveMesh | undefined) {
	if (!mesh) return;
	const geometry = mesh.geometry;
	mesh.destroy();
	geometry.destroy(true);
}

function createProjectivePageResources(
	layer: Container,
	bounds: Readonly<ProjectiveSurfaceBounds>,
	slots: readonly PageMotionSlot[],
	resolution: number,
	maskTexture?: RenderTexture,
): ProjectivePageResources {
	let texture: RenderTexture | undefined;
	let pageMesh: PerspectiveMesh | undefined;
	const slotSurfaces = new Map<number, ProjectiveSlotSurface>();
	try {
		texture = RenderTexture.create({
			width: bounds.width,
			height: bounds.height,
			resolution,
		});
		pageMesh = createProjectiveMesh(texture);
		layer.addChild(pageMesh);
		for (const slot of slots) {
			if (slotSurfaces.has(slot.slotIndex)) {
				throw new RangeError(`Duplicate projective slot surface ${slot.slotIndex}`);
			}
			let slotTexture: Texture | undefined;
			let slotMaskTexture: Texture | undefined;
			let mesh: PerspectiveMesh | undefined;
			try {
				const frame = new Rectangle(
					slot.center.x - slot.size.width / 2 - bounds.x,
					slot.center.y - slot.size.height / 2 - bounds.y,
					slot.size.width,
					slot.size.height,
				);
				slotTexture = new Texture({ source: texture.source, frame });
				slotMaskTexture = maskTexture
					? new Texture({ source: maskTexture.source, frame })
					: undefined;
				mesh = createProjectiveMesh(slotTexture);
				layer.addChild(mesh);
				slotSurfaces.set(slot.slotIndex, {
					mesh,
					texture: slotTexture,
					maskTexture: slotMaskTexture,
				});
			} catch (error) {
				destroyProjectiveMesh(mesh);
				slotTexture?.destroy(false);
				slotMaskTexture?.destroy(false);
				throw error;
			}
		}
		return {
			texture,
			pageMesh,
			slotSurfaces,
			captureTransform: new Matrix(1, 0, 0, 1, -bounds.x, -bounds.y),
		};
	} catch (error) {
		destroyProjectiveMesh(pageMesh);
		for (const surface of slotSurfaces.values()) {
			destroyProjectiveMesh(surface.mesh);
			surface.texture.destroy(false);
			surface.maskTexture?.destroy(false);
		}
		texture?.destroy(true);
		throw error;
	}
}

const ORIGINAL_LIGHT_AMBIENT = 0.4;
const ORIGINAL_LIGHT_DIFFUSE = 0.6;
const ORIGINAL_DEPTH_CURVE = 0.8;

const PAGE_LIGHT_VERTEX = `
in vec2 aPosition;
in vec2 aUV;
in float aBrightness;
in float aClipDepth;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform mat3 uTextureMatrix;
uniform vec4 uWorldColorAlpha;
uniform vec4 uColor;

out vec2 vUV;
out vec4 vColor;
out float vBrightness;

void main(void) {
	mat3 modelViewProjectionMatrix = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
	gl_Position = vec4((modelViewProjectionMatrix * vec3(aPosition, 1.0)).xy, aClipDepth, 1.0);
	vUV = (uTextureMatrix * vec3(aUV, 1.0)).xy;
	vColor = uWorldColorAlpha * uColor;
	vBrightness = aBrightness;
}
`;

const PAGE_LIGHT_FRAGMENT = `
in vec2 vUV;
in vec4 vColor;
in float vBrightness;

uniform sampler2D uTexture;
uniform float uColorMultiplier;

out vec4 finalColor;

void main(void) {
	vec4 sampled = texture(uTexture, vUV);
	finalColor = sampled * vColor * vec4(vec3(vBrightness * uColorMultiplier), 1.0);
}
`;

const PAGE_BACKDROP_VERTEX = `
in vec2 aPosition;
in vec2 aUV;
in float aBrightness;
in float aClipDepth;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform mat3 uTextureMatrix;
uniform mat3 uMaskTextureMatrix;
uniform vec2 uDesignSize;
uniform vec4 uWorldColorAlpha;
uniform vec4 uColor;

out vec2 vUV;
out vec2 vMaskUV;
out vec2 vScreenUV;
out vec4 vColor;
out float vBrightness;

void main(void) {
	mat3 modelViewProjectionMatrix = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
	vec3 clipPosition = modelViewProjectionMatrix * vec3(aPosition, 1.0);
	gl_Position = vec4(clipPosition.xy, aClipDepth, 1.0);
	vUV = (uTextureMatrix * vec3(aUV, 1.0)).xy;
	vMaskUV = (uMaskTextureMatrix * vec3(aUV, 1.0)).xy;
	// Source coordinate space is the resolved Launcher design viewport.
	// PerspectiveMesh writes its final projected design-space point to aPosition,
	// so the backdrop remains screen-aligned instead of rotating with the page.
	vScreenUV = aPosition / uDesignSize;
	vColor = uWorldColorAlpha * uColor;
	vBrightness = aBrightness;
}
`;

const PAGE_BACKDROP_FRAGMENT = `
in vec2 vUV;
in vec2 vMaskUV;
in vec2 vScreenUV;
in vec4 vColor;
in float vBrightness;

uniform sampler2D uTexture;
uniform sampler2D uMaskTexture;
uniform sampler2D uBackdropTexture;
uniform float uColorMultiplier;

out vec4 finalColor;

void main(void) {
	vec4 foreground = texture(uTexture, vUV);
	float coverage = max(texture(uMaskTexture, vMaskUV).a, foreground.a);
	vec3 backdrop = texture(uBackdropTexture, vScreenUV).rgb;
	vec3 composited = foreground.rgb + backdrop * max(0.0, coverage - foreground.a);
	finalColor = vec4(composited, coverage) * vColor * vec4(vec3(vBrightness * uColorMultiplier), 1.0);
}
`;

function normalizedOriginalDepth(z: number, camera: Readonly<PerspectiveCamera>) {
	const screenDepth = projectiveClipDepthAtZ(0, camera);
	return (projectiveClipDepthAtZ(z, camera) - screenDepth) / (1 - screenDepth);
}

/** Per-vertex clip depth for one projective plane in the recovered camera. */
export function projectivePlaneClipDepths(
	pose: Readonly<SpatialNode>,
	size: Readonly<{ width: number; height: number }>,
	uvs: ArrayLike<number>,
	camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
) {
	if (uvs.length % 2 !== 0)
		throw new RangeError("Projective UV data must contain coordinate pairs");
	const depths = new Float32Array(uvs.length / 2);
	for (let index = 0; index < depths.length; index++) {
		const local = {
			x: (uvs[index * 2]! - 0.5) * size.width * pose.scale,
			y: (uvs[index * 2 + 1]! - 0.5) * size.height * pose.scale,
			z: 0,
		};
		const rotated = rotateVector(local, pose.rotation);
		depths[index] = projectiveClipDepthAtZ(pose.position.z + rotated.z, camera);
	}
	return depths;
}

/** Port of TextureBatchWithDirLightMaterial's recovered vertex-light formula. */
export function originalDirectionalBrightness(
	rotationY: number,
	worldZ: number,
	camera: Readonly<PerspectiveCamera>,
) {
	return originalDirectionalBrightnessForNormalZ(Math.cos(rotationY), worldZ, camera);
}

/** Same recovered material formula for an arbitrary pre-rotated face normal. */
export function originalDirectionalBrightnessForNormalZ(
	normalZ: number,
	worldZ: number,
	camera: Readonly<PerspectiveCamera>,
) {
	const directional = ORIGINAL_LIGHT_AMBIENT + ORIGINAL_LIGHT_DIFFUSE * Math.max(0, normalZ);
	const depth = Math.sin(normalizedOriginalDepth(worldZ, camera) * ORIGINAL_DEPTH_CURVE);
	return Math.min(1, Math.max(0, directional - depth));
}

/** Creates one owner-managed shader using the original directional material. */
export function createProjectiveTextureShader(
	texture: Texture,
	mask?: Texture,
	backdrop?: Texture,
	designSize: Readonly<LauncherViewportSize> = DEFAULT_DESKTOP_LAYOUT.viewport,
) {
	if ((mask === undefined) !== (backdrop === undefined)) {
		throw new Error("Projective backdrop composition requires both mask and backdrop textures");
	}
	const resources: Record<string, unknown> = {
		uTexture: texture.source,
		uSampler: texture.source.style,
		textureUniforms: {
			uTextureMatrix: { type: "mat3x3<f32>", value: texture.textureMatrix.mapCoord },
		},
	};
	const colorUniforms = new UniformGroup(
		{ uColorMultiplier: { type: "f32", value: 1 } },
		{ isStatic: true },
	);
	resources.colorUniforms = colorUniforms;
	if (mask && backdrop) {
		resources.uMaskTexture = mask.source;
		resources.uMaskSampler = mask.source.style;
		resources.uBackdropTexture = backdrop.source;
		resources.uBackdropSampler = backdrop.source.style;
		resources.maskTextureUniforms = {
			uMaskTextureMatrix: { type: "mat3x3<f32>", value: mask.textureMatrix.mapCoord },
		};
		resources.designUniforms = {
			uDesignSize: {
				type: "vec2<f32>",
				value: new Float32Array([designSize.width, designSize.height]),
			},
		};
	}
	const shader = new Shader({
		glProgram: GlProgram.from({
			name: backdrop
				? "launcher-page-backdrop-directional-light"
				: "launcher-page-directional-light",
			vertex: backdrop ? PAGE_BACKDROP_VERTEX : PAGE_LIGHT_VERTEX,
			fragment: backdrop ? PAGE_BACKDROP_FRAGMENT : PAGE_LIGHT_FRAGMENT,
		}),
		resources,
	}) as ProjectiveTextureShader;
	shader.texture = texture;
	shader.colorUniforms = colorUniforms;
	return shader;
}

/**
 * One captured page source with two mutually exclusive presentation paths:
 * a whole-page mesh and cropped meshes for each mode-local logical slot.
 */
export class ProjectivePageSurface {
	private readonly source: Container;
	private readonly texture: RenderTexture;
	private readonly maskTexture: RenderTexture | undefined;
	private readonly backdropTexture: Texture | undefined;
	private readonly pageMesh: PerspectiveMesh;
	private readonly shaders = new Map<PerspectiveMesh, ProjectiveTextureShader>();
	private readonly slotSurfaces: Map<number, ProjectiveSlotSurface>;
	private readonly captureTransform: Matrix;
	private readonly directionallyLitMeshes = new Set<PerspectiveMesh>();
	private readonly depthTestedMeshes = new Set<PerspectiveMesh>();
	private readonly designSize: Readonly<LauncherViewportSize>;

	constructor(
		source: Container,
		layer: Container,
		bounds: Readonly<ProjectiveSurfaceBounds>,
		slots: readonly PageMotionSlot[],
		renderer: WebGLRenderer,
		designRasterScale: number,
		maskTexture?: RenderTexture,
		backdropTexture?: Texture,
		designSize: Readonly<LauncherViewportSize> = DEFAULT_DESKTOP_LAYOUT.viewport,
	) {
		if (backdropTexture && !maskTexture) {
			throw new Error("Projective backdrop composition requires a slot mask");
		}
		const resources = createProjectivePageResources(
			layer,
			bounds,
			slots,
			designRasterScale,
			maskTexture,
		);
		this.source = source;
		this.backdropTexture = backdropTexture;
		this.designSize = designSize;
		this.maskTexture = maskTexture;
		this.texture = resources.texture;
		this.captureTransform = resources.captureTransform;
		this.pageMesh = resources.pageMesh;
		this.slotSurfaces = resources.slotSurfaces;
	}

	capture(renderer: WebGLRenderer) {
		renderer.render({
			container: this.source,
			target: this.texture,
			transform: this.captureTransform,
			clear: true,
		});
	}

	/** Compiles every shader needed by the next frame before display ownership changes. */
	preflightPage() {
		this.ensureShader(this.pageMesh, this.texture, this.maskTexture);
	}

	preflightSlot(slotIndex: number) {
		const surface = this.slotSurfaces.get(slotIndex);
		if (!surface) throw new RangeError(`Missing projective slot surface ${slotIndex}`);
		this.ensureShader(surface.mesh, surface.texture, surface.maskTexture);
	}

	presentPage(presentation: Readonly<PageMotionPageFrame>, camera?: Readonly<PerspectiveCamera>) {
		this.hideSlots();
		this.pageMesh.shader = this.ensureShader(this.pageMesh, this.texture, this.maskTexture);
		this.applySurfaceLighting(this.pageMesh, presentation, camera);
		this.applyPresentation(this.pageMesh, presentation, camera, false);
	}

	presentSlot(
		slotIndex: number,
		presentation: Readonly<ProjectiveMeshPresentation>,
		camera?: Readonly<PerspectiveCamera>,
		depthComposition = false,
	) {
		this.pageMesh.visible = false;
		const surface = this.slotSurfaces.get(slotIndex);
		if (!surface) throw new RangeError(`Missing projective slot surface ${slotIndex}`);
		const { mesh } = surface;
		mesh.shader = this.ensureShader(mesh, surface.texture, surface.maskTexture);
		this.applyColorMultiplier(mesh, presentation.colorMultiplier);
		this.applySurfaceLighting(mesh, presentation, camera);
		this.applyPresentation(mesh, presentation, camera, depthComposition);
	}

	hide() {
		this.pageMesh.visible = false;
		this.hideSlots();
	}

	destroy() {
		for (const shader of this.shaders.values()) shader.destroy();
		this.shaders.clear();
		this.directionallyLitMeshes.clear();
		this.depthTestedMeshes.clear();
		destroyProjectiveMesh(this.pageMesh);
		for (const surface of this.slotSurfaces.values()) {
			destroyProjectiveMesh(surface.mesh);
			surface.texture.destroy(false);
			surface.maskTexture?.destroy(false);
		}
		this.texture.destroy(true);
		this.slotSurfaces.clear();
	}

	private hideSlots() {
		for (const { mesh } of this.slotSurfaces.values()) mesh.visible = false;
	}

	private applySurfaceLighting(
		mesh: PerspectiveMesh,
		presentation: Readonly<ProjectiveMeshPresentation>,
		camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
	) {
		const lighting = presentation.surfaceLighting;
		if (!lighting) {
			if (this.directionallyLitMeshes.delete(mesh)) {
				this.setBrightness(mesh, () => 1);
			}
			return;
		}
		if (
			lighting.kind !== "original-directional" ||
			lighting.lightDirection.x !== 0 ||
			lighting.lightDirection.y !== 0 ||
			lighting.lightDirection.z !== -1
		) {
			throw new RangeError("Unsupported projective surface lighting declaration");
		}
		this.directionallyLitMeshes.add(mesh);
		const uvs = mesh.geometry.uvs;
		this.setBrightness(mesh, (index) => {
			const localX = (uvs[index * 2]! - 0.5) * mesh.texture.width * presentation.pose.scale;
			const worldZ = presentation.pose.position.z - localX * Math.sin(presentation.pose.rotation.y);
			return originalDirectionalBrightness(presentation.pose.rotation.y, worldZ, camera);
		});
	}

	private ensureShader(mesh: PerspectiveMesh, texture: Texture, mask?: Texture) {
		const existing = this.shaders.get(mesh);
		if (existing) return existing;
		const shader = createProjectiveTextureShader(
			texture,
			this.backdropTexture ? mask : undefined,
			this.backdropTexture,
			this.designSize,
		);
		try {
			// Shader compilation can fail before a frame commits. Only mutate the
			// reusable surface after compilation succeeds, so retry cannot append a
			// second orphaned Pixi buffer to the same Geometry.
			mesh.geometry.addAttribute(
				"aBrightness",
				new Float32Array(mesh.geometry.uvs.length / 2).fill(1),
			);
			this.shaders.set(mesh, shader);
			return shader;
		} catch (error) {
			shader.destroy();
			throw error;
		}
	}

	private setBrightness(mesh: PerspectiveMesh, valueAt: (index: number) => number) {
		const brightness = mesh.geometry.getBuffer("aBrightness");
		const values = brightness.data as Float32Array;
		for (let index = 0; index < values.length; index++) values[index] = valueAt(index);
		brightness.update();
	}

	private applyColorMultiplier(mesh: PerspectiveMesh, multiplier = 1) {
		const shader = this.shaders.get(mesh);
		if (!shader) throw new Error("Projective surface color requires a compiled shader");
		if (shader.colorUniforms.uniforms.uColorMultiplier === multiplier) return;
		shader.colorUniforms.uniforms.uColorMultiplier = multiplier;
		shader.colorUniforms.update();
	}

	private applyPresentation(
		mesh: PerspectiveMesh,
		presentation: Readonly<ProjectiveMeshPresentation>,
		camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
		depthComposition: boolean,
	) {
		const quad = projectPlane(
			presentation.pose,
			{ width: mesh.texture.width, height: mesh.texture.height },
			camera,
		);
		mesh.setCorners(
			quad.topLeft.x,
			quad.topLeft.y,
			quad.topRight.x,
			quad.topRight.y,
			quad.bottomRight.x,
			quad.bottomRight.y,
			quad.bottomLeft.x,
			quad.bottomLeft.y,
		);
		mesh.visible = presentation.visible;
		mesh.alpha = presentation.alpha;
		mesh.zIndex = presentation.renderOrder;
		this.applyDepthComposition(mesh, presentation, camera, depthComposition);
	}

	private applyDepthComposition(
		mesh: PerspectiveMesh,
		presentation: Readonly<ProjectiveMeshPresentation>,
		camera: Readonly<PerspectiveCamera>,
		enabled: boolean,
	) {
		mesh.state.depthTest = enabled;
		mesh.state.depthMask = true;
		// Source: PageWithRenderTarget.createPageMaterial() disables blending for
		// the batch Cell surface used by PageScrollAnimationRotateIcon.
		mesh.state.blendMode = enabled ? "none" : "normal";
		const depth = mesh.geometry.getBuffer("aClipDepth");
		if (!enabled) {
			if (!this.depthTestedMeshes.delete(mesh)) return;
			(depth.data as Float32Array).fill(0);
			depth.update();
			return;
		}
		this.depthTestedMeshes.add(mesh);
		depth.data = projectivePlaneClipDepths(
			presentation.pose,
			{ width: mesh.texture.width, height: mesh.texture.height },
			mesh.geometry.uvs,
			camera,
		);
		depth.update();
	}
}
