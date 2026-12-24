import {
	Container,
	GlProgram,
	Matrix,
	Mesh,
	MeshGeometry,
	Shader,
	Sprite,
	Texture,
	UniformGroup,
} from "pixi.js";
import { DEFAULT_DESKTOP_LAYOUT, type LauncherViewportSize } from "../layout/design";
import type { ThemeSurfaceCoverage, ThemeSurfaceSpec } from "../theme/contract";
import { themeSurfaceForegroundUrl } from "../theme/contract";
import type { ThemeBackdropRenderer } from "./themeBackdropRenderer";

/**
 * Source: original `BatchBackground` (`view/b.java`) adds four pixels to both
 * Cell dimensions, but `PageView.M0()` attaches it only for normal-phone Aero.
 * Transparent TwoTextureBatch surfaces and Dock/system surfaces remain exact.
 */
export const ORIGINAL_GAUSSIAN_SURFACE_OVERLAP = 4;

export function backdropSurfaceSize(width: number, height: number, coverage: ThemeSurfaceCoverage) {
	const overlap = coverage === "cell-overlap-4" ? ORIGINAL_GAUSSIAN_SURFACE_OVERLAP : 0;
	return {
		width: width + overlap,
		height: height + overlap,
	};
}

const BACKDROP_VERTEX = `
in vec2 aPosition;
in vec2 aUV;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform vec4 uColor;
uniform mat3 uDesignInverseMatrix;
uniform vec2 uDesignSize;

out vec2 vBackdropUV;
out vec4 vColor;

void main(void) {
	vec3 worldPosition = uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
	gl_Position = vec4((uProjectionMatrix * worldPosition).xy, 0.0, 1.0);
	vBackdropUV = (uDesignInverseMatrix * worldPosition).xy / uDesignSize;
	vColor = uWorldColorAlpha * uColor;
}
`;

const BACKDROP_FRAGMENT = `
in vec2 vBackdropUV;
in vec4 vColor;

uniform sampler2D uBackdropTexture;

out vec4 finalColor;

void main(void) {
	vec4 backdrop = texture(uBackdropTexture, clamp(vBackdropUV, vec2(0.0), vec2(1.0)));
	finalColor = backdrop * vColor;
}
`;

const LOCAL_BACKDROP_VERTEX = `
in vec2 aPosition;
in vec2 aUV;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform vec4 uColor;

out vec2 vBackdropUV;
out vec4 vColor;

void main(void) {
	vec3 worldPosition = uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
	gl_Position = vec4((uProjectionMatrix * worldPosition).xy, 0.0, 1.0);
	vBackdropUV = aUV;
	vColor = uWorldColorAlpha * uColor;
}
`;

const LOCAL_BACKDROP_FRAGMENT = `
in vec2 vBackdropUV;
in vec4 vColor;

uniform sampler2D uBackdropTexture;

out vec4 finalColor;

void main(void) {
	finalColor = texture(uBackdropTexture, vBackdropUV) * vColor;
}
`;

// The package backN images in Gaussian themes are translucent. Blending two
// separately composited Sprites would add their alpha and brighten the Cell.
// Interpolate the two premultiplied foreground samples before the one normal
// blend over the unchanged backdrop instead.
const FOREGROUND_BLEND_VERTEX = `
in vec2 aPosition;
in vec2 aUV;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform vec4 uColor;

out vec2 vUV;
out vec4 vColor;

void main(void) {
	gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
	vUV = aUV;
	vColor = uWorldColorAlpha * uColor;
}
`;

const FOREGROUND_BLEND_FRAGMENT = `
in vec2 vUV;
in vec4 vColor;

uniform sampler2D uFromTexture;
uniform sampler2D uToTexture;
uniform float uProgress;

out vec4 finalColor;

void main(void) {
	finalColor = mix(texture(uFromTexture, vUV), texture(uToTexture, vUV), uProgress) * vColor;
}
`;

interface ThemeSurfaceLayer {
	readonly root: Container;
	readonly foreground: Sprite;
	readonly width: number;
	readonly height: number;
}

export interface TextureThemeSurfaceView extends ThemeSurfaceLayer {
	readonly backdrop: undefined;
	readonly kind: "texture";
	readonly coverage: undefined;
}

export interface BackdropCompositeThemeSurfaceView extends ThemeSurfaceLayer {
	readonly backdrop: Mesh<MeshGeometry, Shader>;
	readonly kind: "backdrop-composite";
	readonly coverage: ThemeSurfaceCoverage;
}

export type ThemeSurfaceView = TextureThemeSurfaceView | BackdropCompositeThemeSurfaceView;

/** Texture-only slot cover; it never claims ownership of a backdrop. */
export interface ThemeSurfaceForegroundOverlay extends ThemeSurfaceLayer {
	readonly kind: "texture";
	readonly coverage: undefined;
}

/** A single foreground draw for translucent package textures; no second backdrop. */
export interface ThemeSurfaceForegroundBlend {
	readonly kind: "foreground-blend";
	readonly root: Container;
	readonly mesh: Mesh<MeshGeometry, Shader>;
	readonly shader: Shader;
	readonly uniforms: UniformGroup;
}

export type ThemeSurfaceForegroundTransition =
	| ThemeSurfaceForegroundOverlay
	| ThemeSurfaceForegroundBlend;

type TextureThemeSurfaceSpec = Extract<ThemeSurfaceSpec, { kind: "texture" }>;
type BackdropCompositeThemeSurfaceSpec = Extract<ThemeSurfaceSpec, { kind: "backdrop-composite" }>;

function createThemeSurfaceLayer(
	spec: Readonly<ThemeSurfaceSpec>,
	width: number,
	height: number,
): ThemeSurfaceLayer {
	const root = new Container();
	const foreground = new Sprite(Texture.from(themeSurfaceForegroundUrl(spec)));
	foreground.anchor.set(0.5);
	if (spec.foregroundRotation === "counter-clockwise-90") {
		foreground.rotation = -Math.PI / 2;
		foreground.width = height;
		foreground.height = width;
	} else {
		foreground.width = width;
		foreground.height = height;
	}
	root.addChild(foreground);
	return {
		root,
		foreground,
		width,
		height,
	};
}

function assembleTextureThemeSurface(
	spec: Readonly<TextureThemeSurfaceSpec>,
	width: number,
	height: number,
): TextureThemeSurfaceView {
	return {
		...createThemeSurfaceLayer(spec, width, height),
		backdrop: undefined,
		kind: "texture",
		coverage: undefined,
	};
}

function assembleBackdropCompositeThemeSurface(
	spec: Readonly<BackdropCompositeThemeSurfaceSpec>,
	width: number,
	height: number,
	backdrop: Mesh<MeshGeometry, Shader>,
): BackdropCompositeThemeSurfaceView {
	const layer = createThemeSurfaceLayer(spec, width, height);
	layer.root.addChildAt(backdrop, 0);
	return { ...layer, backdrop, kind: "backdrop-composite", coverage: spec.coverage };
}

/** The one semantic creation boundary for both runtime and isolated consumers. */
export function createThemeSurface(
	spec: Readonly<ThemeSurfaceSpec>,
	width: number,
	height: number,
	renderer?: ThemeSurfaceRenderer,
) {
	if (renderer) return renderer.create(spec, width, height);
	if (spec.kind === "backdrop-composite") {
		throw new Error("Backdrop-composite surfaces require ThemeSurfaceRenderer");
	}
	return assembleTextureThemeSurface(spec, width, height);
}

/**
 * Covers a new texture surface with its old package foreground. Composite
 * surfaces use ThemeSurfaceRenderer.createForegroundBlend() instead.
 */
export function createThemeSurfaceForegroundOverlay(
	spec: Readonly<TextureThemeSurfaceSpec>,
	width: number,
	height: number,
): ThemeSurfaceForegroundOverlay {
	return { ...createThemeSurfaceLayer(spec, width, height), kind: "texture", coverage: undefined };
}

/**
 * Creates semantic theme surfaces. Backdrop surfaces share one unit quad, one
 * Shader and one design-space transform; movement never allocates or mutates a
 * per-Cell Texture. If the resolved interaction policy enables Aero's local
 * drag post-effect, the scene may temporarily attach one exact-size live layer
 * above that surface's unchanged static backdrop. This renderer owns the
 * composition/blend boundary and never captures the scene or owns its timing.
 */
export class ThemeSurfaceRenderer {
	private readonly compositeSurfaces = new Set<BackdropCompositeThemeSurfaceView>();
	private readonly foregroundBlends = new Set<ThemeSurfaceForegroundBlend>();
	private readonly backdrop: Readonly<ThemeBackdropRenderer>;
	private readonly backdropGeometry: MeshGeometry | undefined;
	private readonly backdropShader: Shader | undefined;
	private readonly localBackdropShader: Shader | undefined;
	private readonly foregroundBlendProgram: GlProgram | undefined;
	private readonly backdropUniforms: UniformGroup | undefined;
	private readonly designInverseMatrix = new Matrix();
	private designRoot: Container | undefined;
	private liveBackdropMesh: Mesh<MeshGeometry, Shader> | undefined;
	private liveBackdropSurface: BackdropCompositeThemeSurfaceView | undefined;
	private projectiveCaptureActive = false;

	constructor(
		backdrop: Readonly<ThemeBackdropRenderer>,
		designSize: Readonly<LauncherViewportSize> = DEFAULT_DESKTOP_LAYOUT.viewport,
	) {
		this.backdrop = backdrop;
		const surface = backdrop.resolveOutput("surface");
		if (!surface) {
			this.backdropGeometry = undefined;
			this.backdropShader = undefined;
			this.localBackdropShader = undefined;
			this.foregroundBlendProgram = undefined;
			this.backdropUniforms = undefined;
			return;
		}

		let geometry: MeshGeometry | undefined;
		let shader: Shader | undefined;
		let localShader: Shader | undefined;
		let foregroundBlendProgram: GlProgram | undefined;
		let uniforms: UniformGroup | undefined;
		try {
			geometry = new MeshGeometry({
				positions: new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]),
				uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
				indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
			});
			uniforms = new UniformGroup(
				{
					uDesignInverseMatrix: {
						type: "mat3x3<f32>",
						value: this.designInverseMatrix,
					},
					uDesignSize: {
						type: "vec2<f32>",
						value: new Float32Array([designSize.width, designSize.height]),
					},
				},
				{ isStatic: true },
			);
			shader = new Shader({
				glProgram: GlProgram.from({
					name: "launcher-screen-space-backdrop-surface",
					vertex: BACKDROP_VERTEX,
					fragment: BACKDROP_FRAGMENT,
				}),
				resources: {
					backdropUniforms: uniforms,
					uBackdropTexture: surface.source,
					uBackdropSampler: surface.source.style,
				},
			});
			localShader = new Shader({
				glProgram: GlProgram.from({
					name: "launcher-local-live-backdrop-surface",
					vertex: LOCAL_BACKDROP_VERTEX,
					fragment: LOCAL_BACKDROP_FRAGMENT,
				}),
				resources: {
					uBackdropTexture: surface.source,
					uBackdropSampler: surface.source.style,
				},
			});
			foregroundBlendProgram = GlProgram.from({
				name: "launcher-translucent-foreground-blend",
				vertex: FOREGROUND_BLEND_VERTEX,
				fragment: FOREGROUND_BLEND_FRAGMENT,
			});
		} catch (error) {
			foregroundBlendProgram?.destroy();
			localShader?.destroy(true);
			shader?.destroy(true);
			geometry?.destroy(true);
			throw error;
		}
		this.backdropGeometry = geometry;
		this.backdropUniforms = uniforms;
		this.backdropShader = shader;
		this.localBackdropShader = localShader;
		this.foregroundBlendProgram = foregroundBlendProgram;
	}

	connectDesignRoot(root: Container) {
		this.designRoot = root;
		this.sync();
	}

	create(spec: Readonly<ThemeSurfaceSpec>, width: number, height: number): ThemeSurfaceView {
		if (spec.kind === "texture") return assembleTextureThemeSurface(spec, width, height);

		let backdrop: Mesh<MeshGeometry, Shader> | undefined;
		try {
			const surface = this.backdrop.resolveOutput("surface");
			if (!surface || !this.backdropGeometry || !this.backdropShader) {
				throw new Error("Backdrop-composite surface requires a theme surface output");
			}
			backdrop = new Mesh({
				geometry: this.backdropGeometry,
				shader: this.backdropShader,
				texture: surface,
			});
			const backdropSize = backdropSurfaceSize(width, height, spec.coverage);
			backdrop.scale.set(backdropSize.width, backdropSize.height);
			const view = assembleBackdropCompositeThemeSurface(spec, width, height, backdrop);
			this.compositeSurfaces.add(view);
			return view;
		} catch (error) {
			backdrop?.destroy();
			throw error;
		}
	}

	createForegroundBlend(
		spec: Readonly<BackdropCompositeThemeSurfaceSpec>,
		width: number,
		height: number,
	): ThemeSurfaceForegroundBlend {
		const geometry = this.backdropGeometry;
		const program = this.foregroundBlendProgram;
		if (!geometry || !program) throw new Error("Foreground blend requires a theme surface output");
		const texture = Texture.from(themeSurfaceForegroundUrl(spec));
		const uniforms = new UniformGroup({ uProgress: { type: "f32", value: 0 } }, { isStatic: true });
		let shader: Shader | undefined;
		let mesh: Mesh<MeshGeometry, Shader> | undefined;
		try {
			shader = new Shader({
				glProgram: program,
				resources: {
					uFromTexture: texture.source,
					uFromSampler: texture.source.style,
					uToTexture: texture.source,
					uToSampler: texture.source.style,
					foregroundBlendUniforms: uniforms,
				},
			});
			mesh = new Mesh({ geometry, shader, texture });
			if (spec.foregroundRotation === "counter-clockwise-90") {
				mesh.rotation = -Math.PI / 2;
				mesh.scale.set(height, width);
			} else {
				mesh.scale.set(width, height);
			}
			const root = new Container();
			root.visible = false;
			root.addChild(mesh);
			const blend = { kind: "foreground-blend", root, mesh, shader, uniforms } as const;
			this.foregroundBlends.add(blend);
			return blend;
		} catch (error) {
			mesh?.destroy();
			shader?.destroy();
			throw error;
		}
	}

	setForegroundBlend(
		blend: Readonly<ThemeSurfaceForegroundBlend>,
		from: Readonly<BackdropCompositeThemeSurfaceSpec>,
		to: Readonly<BackdropCompositeThemeSurfaceSpec>,
	) {
		const fromTexture = Texture.from(themeSurfaceForegroundUrl(from));
		const toTexture = Texture.from(themeSurfaceForegroundUrl(to));
		blend.shader.resources.uFromTexture = fromTexture.source;
		blend.shader.resources.uFromSampler = fromTexture.source.style;
		blend.shader.resources.uToTexture = toTexture.source;
		blend.shader.resources.uToSampler = toTexture.source.style;
		blend.mesh.texture = fromTexture;
		this.sampleForegroundBlend(blend, 0);
	}

	sampleForegroundBlend(blend: Readonly<ThemeSurfaceForegroundBlend>, progress: number) {
		blend.uniforms.uniforms.uProgress = progress;
		blend.uniforms.update();
	}

	setForeground(
		view: Readonly<ThemeSurfaceView | ThemeSurfaceForegroundOverlay>,
		spec: Readonly<ThemeSurfaceSpec>,
	) {
		if (view.kind !== spec.kind) {
			throw new Error("A theme surface cannot change rendering capability during its lifetime");
		}
		if (spec.kind === "backdrop-composite" && view.coverage !== spec.coverage) {
			throw new Error("A theme surface cannot change backdrop coverage during its lifetime");
		}
		view.foreground.texture = Texture.from(themeSurfaceForegroundUrl(spec));
	}

	/** Updates one shared matrix; no surface performs CPU-side UV work per frame. */
	sync() {
		const designRoot = this.designRoot;
		if (!designRoot || !this.backdropUniforms) return;
		designRoot.updateLocalTransform();
		this.designInverseMatrix.copyFrom(designRoot.localTransform).invert();
		this.backdropUniforms.update();
		this.pruneDestroyedSurfaces();
	}

	/**
	 * Standalone captures render in Launcher design space rather than through
	 * the host letterbox. A cropped pass supplies its original screen-space
	 * origin so backdrop UVs remain identical before and after capture.
	 */
	setDesignSpaceCapture(
		active: boolean,
		origin: Readonly<{ x: number; y: number }> = { x: 0, y: 0 },
	) {
		if (!this.backdropUniforms) return;
		if (!active) {
			this.sync();
			return;
		}
		this.designInverseMatrix.set(1, 0, 0, 1, origin.x, origin.y);
		this.backdropUniforms.update();
	}

	/**
	 * Attaches the single local post-effect layer above a complete Cell's static
	 * backdrop. The static layer remains unchanged so callers can crossfade
	 * without changing geometry, Shader ownership, or screen-space sampling.
	 */
	setLiveBackdrop(view: Readonly<BackdropCompositeThemeSurfaceView>, texture: Texture | undefined) {
		if (!this.backdropGeometry || !this.localBackdropShader) {
			return false;
		}
		if (this.liveBackdropSurface && this.liveBackdropSurface !== view) {
			this.detachLiveBackdrop(this.liveBackdropSurface);
		}
		if (!texture) {
			this.detachLiveBackdrop(view);
			return true;
		}
		if (!this.liveBackdropMesh || this.liveBackdropMesh.destroyed) {
			this.liveBackdropMesh = new Mesh({
				geometry: this.backdropGeometry,
				shader: this.localBackdropShader,
				texture,
			});
		}
		const liveBackdrop = this.liveBackdropMesh;
		this.localBackdropShader.resources.uBackdropTexture = texture.source;
		this.localBackdropShader.resources.uBackdropSampler = texture.source.style;
		liveBackdrop.texture = texture;
		// Source: `CellGaussianPart.e()` creates the long-press Gaussian node at
		// exact Cell width/height; the +4 BatchBackground overlap is static-only.
		liveBackdrop.scale.set(view.width, view.height);
		if (this.liveBackdropSurface !== view || liveBackdrop.parent !== view.root) {
			liveBackdrop.alpha = 0;
			liveBackdrop.renderable = false;
			view.root.addChildAt(liveBackdrop, view.root.getChildIndex(view.foreground));
		}
		this.liveBackdropSurface = view;
		return true;
	}

	setLiveBackdropBlend(view: Readonly<BackdropCompositeThemeSurfaceView>, blend: number) {
		const liveBackdrop = this.liveBackdropMesh;
		if (this.liveBackdropSurface !== view || !liveBackdrop) return false;
		const clampedBlend = Math.min(1, Math.max(0, blend));
		liveBackdrop.alpha = clampedBlend;
		liveBackdrop.renderable = !this.projectiveCaptureActive && clampedBlend > 0;
		return true;
	}

	/** Projective captures contain foregrounds only; final page shaders resample the backdrop. */
	setProjectiveCapture(active: boolean) {
		this.projectiveCaptureActive = active;
		this.pruneDestroyedSurfaces();
		for (const surface of this.compositeSurfaces) {
			surface.backdrop.renderable = !active;
		}
		if (this.liveBackdropMesh) {
			this.liveBackdropMesh.renderable = !active && this.liveBackdropMesh.alpha > 0;
		}
	}

	destroy() {
		if (this.liveBackdropSurface) this.detachLiveBackdrop(this.liveBackdropSurface);
		this.compositeSurfaces.clear();
		for (const blend of this.foregroundBlends) blend.shader.destroy();
		this.foregroundBlends.clear();
		this.designRoot = undefined;
		this.liveBackdropMesh?.destroy();
		this.liveBackdropMesh = undefined;
		this.localBackdropShader?.destroy(true);
		this.backdropShader?.destroy(true);
		this.foregroundBlendProgram?.destroy();
		this.backdropGeometry?.destroy(true);
	}

	private detachLiveBackdrop(view: Readonly<BackdropCompositeThemeSurfaceView>) {
		if (this.liveBackdropSurface !== view) return;
		this.liveBackdropMesh?.removeFromParent();
		if (this.liveBackdropMesh) {
			this.liveBackdropMesh.alpha = 0;
			this.liveBackdropMesh.renderable = false;
		}
		this.liveBackdropSurface = undefined;
	}

	private pruneDestroyedSurfaces() {
		for (const blend of this.foregroundBlends) {
			if (!blend.root.destroyed) continue;
			blend.shader.destroy();
			this.foregroundBlends.delete(blend);
		}
		for (const surface of this.compositeSurfaces) {
			if (!surface.root.destroyed) continue;
			this.compositeSurfaces.delete(surface);
			if (this.liveBackdropSurface !== surface) continue;
			this.liveBackdropSurface = undefined;
			if (this.liveBackdropMesh?.destroyed) this.liveBackdropMesh = undefined;
		}
	}
}
