import {
	Container,
	GlProgram,
	Graphics,
	Matrix,
	Mesh,
	MeshGeometry,
	Rectangle,
	RenderTexture,
	Shader,
	Sprite,
	Texture,
	type WebGLRenderer,
} from "pixi.js";
import type { AppLaunchFrame } from "../animation/appLaunch";
import {
	originalAppLaunchFaces,
	sampleOriginalAppLaunchMotion,
	type AppLaunchFaceSample,
	type AppLaunchSourceRect,
	type AppLaunchViewport,
} from "../animation/appLaunchMotion";
import {
	ORIGINAL_APP_LAUNCH_SIDE_LENGTH,
	ORIGINAL_APP_LAUNCH_SIDE_THICKNESS,
	appLaunchTextureSampleFrame,
	originalAppLaunchShadowWorldZ,
	originalAppLaunchSideSampleRects,
	type AppLaunchPhysicalSide,
} from "./appLaunchCapture";

export type AppLaunchSideCapture =
	| Readonly<{ kind: "texture"; texture: Texture }>
	| Readonly<{ kind: "screen-sampled"; texture: Texture }>;

export interface AppLaunchCaptureRequest {
	readonly source: Readonly<AppLaunchSourceRect>;
	/** Explicit source layers, already resolved by LauncherScene for page or Dock content. */
	readonly frontSources: readonly Container[];
	readonly side: AppLaunchSideCapture;
	/** Original `shadowRect` reads BG_IMAGE_NAME through an unmodulated texture material. */
	readonly shadowTexture: Texture;
}

export interface AppLaunchRendererOptions {
	readonly renderer: WebGLRenderer;
	readonly layer: Container;
	readonly viewport: Readonly<AppLaunchViewport>;
	readonly designRasterScale: number;
	readonly setDesignSpaceCapture?: (
		active: boolean,
		origin?: Readonly<{ x: number; y: number }>,
	) => void;
}

interface AppLaunchRenderSession {
	source: Readonly<AppLaunchSourceRect>;
}

const APP_LAUNCH_FACE_IDS = ["front", "back", "left", "right", "top", "bottom"] as const;
const APP_LAUNCH_SIDE_IDS = ["left", "right", "top", "bottom"] as const;
const PRISM_VERTEX_COUNT = APP_LAUNCH_FACE_IDS.length * 4;

function repeatedFaceValues(value: number) {
	return [value, value, value, value];
}

const PRISM_UVS = new Float32Array(APP_LAUNCH_FACE_IDS.flatMap(() => [0, 0, 1, 0, 1, 1, 0, 1]));
const PRISM_FACE_INDEX = new Float32Array(
	APP_LAUNCH_FACE_IDS.flatMap((_, faceIndex) => repeatedFaceValues(faceIndex)),
);
const PRISM_INDICES = new Uint32Array(
	APP_LAUNCH_FACE_IDS.flatMap((_, faceIndex) => {
		const first = faceIndex * 4;
		return [first, first + 1, first + 2, first + 2, first + 3, first];
	}),
);

const APP_LAUNCH_PRISM_VERTEX = `
in vec2 aPosition;
in vec2 aUV;
in float aClipDepth;
in float aClipW;
in float aFaceIndex;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform vec4 uColor;

out vec2 vUV;
out vec4 vColor;
out float vFaceIndex;

void main(void) {
	mat3 modelViewProjectionMatrix = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
	vec2 projected = (modelViewProjectionMatrix * vec3(aPosition, 1.0)).xy;
	// aPosition is already the original camera's projected design point. Restore
	// its homogeneous W so the GPU interpolates every face texture perspectively
	// instead of treating the projected quad as an affine 2D polygon.
	gl_Position = vec4(projected * aClipW, aClipDepth * aClipW, aClipW);
	vUV = aUV;
	vColor = uWorldColorAlpha * uColor;
	vFaceIndex = aFaceIndex;
}
`;

const APP_LAUNCH_PRISM_FRAGMENT = `
in vec2 vUV;
in vec4 vColor;
in float vFaceIndex;

uniform sampler2D uFrontTexture;
uniform sampler2D uLeftTexture;
uniform sampler2D uRightTexture;
uniform sampler2D uTopTexture;
uniform sampler2D uBottomTexture;

out vec4 finalColor;

void main(void) {
	vec4 sampled;
	if (vFaceIndex < 0.5) {
		sampled = texture(uFrontTexture, vUV);
	} else if (vFaceIndex < 1.5) {
		sampled = vec4(1.0);
	} else if (vFaceIndex < 2.5) {
		sampled = texture(uLeftTexture, vUV);
	} else if (vFaceIndex < 3.5) {
		sampled = texture(uRightTexture, vUV);
	} else if (vFaceIndex < 4.5) {
		sampled = texture(uTopTexture, vUV);
	} else {
		sampled = texture(uBottomTexture, vUV);
	}
	finalColor = sampled * vColor;
}
`;

function createPrismGeometry() {
	const geometry = new MeshGeometry({
		positions: new Float32Array(PRISM_VERTEX_COUNT * 2),
		uvs: PRISM_UVS,
		indices: PRISM_INDICES,
	});
	geometry.addAttribute("aClipDepth", new Float32Array(PRISM_VERTEX_COUNT));
	geometry.addAttribute("aClipW", new Float32Array(PRISM_VERTEX_COUNT).fill(1));
	geometry.addAttribute("aFaceIndex", PRISM_FACE_INDEX);
	return geometry;
}

function createPrismShader(
	front: RenderTexture,
	sides: ReadonlyMap<AppLaunchPhysicalSide, RenderTexture>,
) {
	const resources: Record<string, unknown> = {
		uFrontTexture: front.source,
		uFrontSampler: front.source.style,
	};
	for (const side of APP_LAUNCH_SIDE_IDS) {
		const texture = sides.get(side);
		if (!texture) throw new Error(`Missing application-launch ${side} texture`);
		const resourceName = `${side[0]!.toUpperCase()}${side.slice(1)}`;
		resources[`u${resourceName}Texture`] = texture.source;
		resources[`u${resourceName}Sampler`] = texture.source.style;
	}
	return new Shader({
		glProgram: GlProgram.from({
			name: "launcher-app-launch-prism",
			vertex: APP_LAUNCH_PRISM_VERTEX,
			fragment: APP_LAUNCH_PRISM_FRAGMENT,
		}),
		resources,
	});
}

/** Flattens the recovered six physical faces into one depth-tested draw. */
export function appLaunchPrismVertexData(faces: readonly AppLaunchFaceSample[]) {
	const byId = new Map(faces.map((face) => [face.id, face]));
	if (faces.length !== APP_LAUNCH_FACE_IDS.length || byId.size !== APP_LAUNCH_FACE_IDS.length) {
		throw new RangeError("Application-launch prism requires six unique faces");
	}
	const positions = new Float32Array(PRISM_VERTEX_COUNT * 2);
	const clipDepths = new Float32Array(PRISM_VERTEX_COUNT);
	const clipWs = new Float32Array(PRISM_VERTEX_COUNT);
	for (const [faceIndex, id] of APP_LAUNCH_FACE_IDS.entries()) {
		const face = byId.get(id);
		if (!face) throw new RangeError(`Application-launch prism is missing its ${id} face`);
		for (let cornerIndex = 0; cornerIndex < 4; cornerIndex++) {
			const vertexIndex = faceIndex * 4 + cornerIndex;
			const corner = face.corners[cornerIndex]!;
			positions[vertexIndex * 2] = corner.x;
			positions[vertexIndex * 2 + 1] = corner.y;
			clipDepths[vertexIndex] = face.clipDepths[cornerIndex]!;
			clipWs[vertexIndex] = face.clipWs[cornerIndex]!;
		}
	}
	return { positions, clipDepths, clipWs };
}

function sideTargetSize(side: AppLaunchPhysicalSide) {
	return side === "left" || side === "right"
		? { width: ORIGINAL_APP_LAUNCH_SIDE_THICKNESS, height: ORIGINAL_APP_LAUNCH_SIDE_LENGTH }
		: { width: ORIGINAL_APP_LAUNCH_SIDE_LENGTH, height: ORIGINAL_APP_LAUNCH_SIDE_THICKNESS };
}

function screenSampleTexture(
	texture: Readonly<Texture>,
	viewport: Readonly<AppLaunchViewport>,
	rect: Readonly<AppLaunchSourceRect>,
) {
	const frame = appLaunchTextureSampleFrame(texture.frame, viewport, rect);
	return new Texture({
		source: texture.source,
		frame: new Rectangle(frame.x, frame.y, frame.width, frame.height),
	});
}

/**
 * Owns the WebGL half of one application-launch surface session.
 *
 * LauncherScene supplies stable scene roots and the clicked Cell rectangle;
 * this renderer captures them once, then remains a total consumer of the same
 * backend-neutral `AppLaunchFrame` used by the live HTML surface. It owns no
 * clock, input state, application DOM or Launcher model objects.
 */
export class AppLaunchRenderer {
	private readonly renderer: WebGLRenderer;
	private readonly layer: Container;
	private readonly viewport: Readonly<AppLaunchViewport>;
	private readonly designRasterScale: number;
	private readonly setDesignSpaceCapture:
		| ((active: boolean, origin?: Readonly<{ x: number; y: number }>) => void)
		| undefined;
	private readonly frontTexture: RenderTexture;
	private readonly shadowTexture: RenderTexture;
	private readonly sampledSideTextures = new Map<AppLaunchPhysicalSide, RenderTexture>();
	private readonly root = new Container({ sortableChildren: true });
	private readonly dim = new Graphics();
	private readonly shadow: Sprite;
	private readonly prismGeometry: MeshGeometry;
	private readonly prismShader: Shader;
	private readonly prism: Mesh<MeshGeometry, Shader>;
	private session: AppLaunchRenderSession | undefined;
	private destroyed = false;

	constructor(options: Readonly<AppLaunchRendererOptions>) {
		if (!Number.isFinite(options.designRasterScale) || options.designRasterScale <= 0) {
			throw new RangeError("App-launch design raster scale must be positive");
		}
		this.renderer = options.renderer;
		this.layer = options.layer;
		this.viewport = options.viewport;
		this.designRasterScale = options.designRasterScale;
		this.setDesignSpaceCapture = options.setDesignSpaceCapture;
		let frontTexture: RenderTexture | undefined;
		let shadowTexture: RenderTexture | undefined;
		let shadow: Sprite | undefined;
		let prismGeometry: MeshGeometry | undefined;
		let prismShader: Shader | undefined;
		let prism: Mesh<MeshGeometry, Shader> | undefined;
		try {
			// One dynamic capture set belongs to the renderer lifetime, not an
			// individual launch. Pixi render groups retain GPU texture bindings
			// between frames, so each launch only resizes and overwrites these sources.
			frontTexture = RenderTexture.create({
				width: 1,
				height: 1,
				resolution: this.designRasterScale,
				dynamic: true,
			});
			shadowTexture = RenderTexture.create({
				width: 1,
				height: 1,
				resolution: this.designRasterScale,
				dynamic: true,
			});
			for (const side of APP_LAUNCH_SIDE_IDS) {
				const size = sideTargetSize(side);
				this.sampledSideTextures.set(
					side,
					RenderTexture.create({
						...size,
						resolution: this.designRasterScale,
						dynamic: true,
					}),
				);
			}

			prismGeometry = createPrismGeometry();
			prismShader = createPrismShader(frontTexture, this.sampledSideTextures);
			prism = new Mesh({ geometry: prismGeometry, shader: prismShader });
			prism.eventMode = "none";
			prism.visible = false;
			prism.zIndex = 0;
			// Source: the proprietary SurfaceFlinger `LayerSTAIconCell` consumes
			// one prism Surface. WebGL depth and back-face culling preserve that
			// continuous assembly; separate painter-sorted faces caused visible pops.
			prism.state.depthTest = true;
			prism.state.depthMask = true;
			prism.state.blendMode = "normal";
			prism.state.culling = true;
			// Pixi's screen-space projection flips Y before GL, so outward faces
			// arrive clockwise in the root framebuffer.
			prism.state.clockwiseFrontFace = true;

			this.root.eventMode = "none";
			this.dim.rect(0, 0, this.viewport.width, this.viewport.height).fill(0x000000);
			this.dim.eventMode = "none";
			// Painter adapter only: every recovered cube Z remains far above this
			// sentinel, so the full-screen dim plane cannot cover a physical face.
			this.dim.zIndex = -1_000_000_000;
			this.root.addChild(this.dim);
			shadow = new Sprite(shadowTexture);
			shadow.eventMode = "none";
			shadow.visible = false;
			this.root.addChild(shadow, prism);
			this.layer.addChild(this.root);
			this.layer.visible = false;
			this.layer.sortableChildren = true;
		} catch (error) {
			this.root.removeFromParent();
			prism?.destroy();
			prismShader?.destroy();
			prismGeometry?.destroy(true);
			if (shadow) {
				shadow.texture = Texture.EMPTY;
				shadow.destroy();
			}
			this.dim.destroy();
			this.root.destroy();
			frontTexture?.destroy(true);
			shadowTexture?.destroy(true);
			for (const texture of this.sampledSideTextures.values()) texture.destroy(true);
			this.sampledSideTextures.clear();
			throw error;
		}
		this.frontTexture = frontTexture;
		this.shadowTexture = shadowTexture;
		this.shadow = shadow;
		this.prismGeometry = prismGeometry;
		this.prismShader = prismShader;
		this.prism = prism;
	}

	get active() {
		return this.session !== undefined;
	}

	begin(request: Readonly<AppLaunchCaptureRequest>) {
		this.assertAlive();
		if (this.session) throw new Error("An application-launch render session is already active");
		const normalized = this.normalizedSource(request.source);
		try {
			this.frontTexture.resize(normalized.width, normalized.height, this.designRasterScale);
			this.shadowTexture.resize(normalized.width, normalized.height, this.designRasterScale);
			this.captureFront(this.frontTexture, normalized, request.frontSources);
			this.captureScreenSample(request.shadowTexture, this.shadowTexture, normalized);
			this.captureSides(request.side, normalized);
			this.session = { source: normalized };
			this.layer.visible = true;
		} catch (error) {
			this.layer.visible = false;
			throw error;
		}
	}

	setSource(source: Readonly<AppLaunchSourceRect>) {
		this.assertAlive();
		if (!this.session) throw new Error("Cannot move an inactive app-launch render session");
		this.session.source = this.validSource(source);
	}

	apply(frame: Readonly<AppLaunchFrame>) {
		this.assertAlive();
		const session = this.session;
		if (!session)
			throw new Error("Cannot apply app-launch motion without an active render session");
		if (frame.phase === "app") {
			this.layer.visible = false;
			return;
		}

		this.layer.visible = true;
		const motion = sampleOriginalAppLaunchMotion(frame.progress, session.source, this.viewport);
		this.dim.alpha = motion.dimAlpha;
		this.shadow.position.set(session.source.x, session.source.y);
		this.shadow.width = session.source.width;
		this.shadow.height = session.source.height;
		// `shadowRect` is the only Web element that still represents the original
		// icon Surface's compositor handoff. The physical prism itself contains an
		// opaque Cell front and opaque application back and must not inherit this.
		this.shadow.alpha = motion.compositeSurfaceAlpha;
		this.shadow.visible = motion.compositeSurfaceAlpha > 0;
		this.shadow.zIndex = originalAppLaunchShadowWorldZ(session.source, this.viewport);
		const prism = appLaunchPrismVertexData(originalAppLaunchFaces(motion, this.viewport));
		this.prismGeometry.positions = prism.positions;
		const clipDepth = this.prismGeometry.getBuffer("aClipDepth");
		clipDepth.data = prism.clipDepths;
		clipDepth.update();
		const clipW = this.prismGeometry.getBuffer("aClipW");
		clipW.data = prism.clipWs;
		clipW.update();
		this.prism.alpha = 1;
		this.prism.visible = true;
	}

	clear() {
		if (!this.session) return;
		this.session = undefined;
		this.layer.visible = false;
		this.shadow.visible = false;
		this.prism.visible = false;
		// Keep both the mesh/render-group topology and its capture sources alive for
		// the next launch. The next begin() resizes and overwrites the same texture.
	}

	destroy() {
		if (this.destroyed) return;
		this.clear();
		this.root.removeFromParent();
		this.shadow.texture = Texture.EMPTY;
		this.prism.destroy();
		this.prismShader.destroy();
		this.prismGeometry.destroy(true);
		this.dim.destroy();
		this.shadow.destroy();
		this.root.destroy();
		this.frontTexture.destroy(true);
		this.shadowTexture.destroy(true);
		for (const texture of this.sampledSideTextures.values()) texture.destroy(true);
		this.sampledSideTextures.clear();
		this.destroyed = true;
	}

	private captureFront(
		target: RenderTexture,
		source: Readonly<AppLaunchSourceRect>,
		sources: readonly Container[],
	) {
		if (sources.length === 0) throw new Error("App-launch capture requires a scene source");
		const transform = new Matrix(1, 0, 0, 1, -source.x, -source.y);
		// Web pass-coordinate adapter: unlike the full-design captures, this pass
		// translates the clicked rectangle to (0,0). Add its design origin back to
		// screen-space material and sensed-shadow UVs. Original Launcher performs
		// the equivalent operation explicitly with `Utils.getUVOnScreen()`.
		this.setDesignSpaceCapture?.(true, { x: source.x, y: source.y });
		try {
			for (const [index, container] of sources.entries()) {
				this.renderer.render({
					container,
					target,
					transform,
					clear: index === 0,
				});
			}
		} finally {
			this.setDesignSpaceCapture?.(false);
		}
	}

	private captureSides(side: Readonly<AppLaunchSideCapture>, source: AppLaunchSourceRect) {
		if (side.kind === "texture") {
			for (const id of APP_LAUNCH_SIDE_IDS) {
				this.captureTexture(side.texture, this.sampledSideTextures.get(id)!);
			}
			return;
		}

		const samples = originalAppLaunchSideSampleRects(source);
		for (const id of APP_LAUNCH_SIDE_IDS) {
			const target = this.sampledSideTextures.get(id)!;
			this.captureScreenSample(side.texture, target, samples[id]);
		}
	}

	private captureTexture(source: Readonly<Texture>, target: RenderTexture) {
		const sprite = new Sprite(source);
		try {
			sprite.width = target.width;
			sprite.height = target.height;
			this.renderer.render({ container: sprite, target, clear: true });
		} finally {
			sprite.texture = Texture.EMPTY;
			sprite.destroy();
		}
	}

	private captureScreenSample(
		source: Readonly<Texture>,
		target: RenderTexture,
		frame: Readonly<AppLaunchSourceRect>,
	) {
		const sample = screenSampleTexture(source, this.viewport, frame);
		try {
			this.captureTexture(sample, target);
		} finally {
			sample.destroy(false);
		}
	}

	private normalizedSource(source: Readonly<AppLaunchSourceRect>): AppLaunchSourceRect {
		this.validSource(source);
		const left = Math.max(0, source.x);
		const top = Math.max(0, source.y);
		const right = Math.min(this.viewport.width, source.x + source.width);
		const bottom = Math.min(this.viewport.height, source.y + source.height);
		if (right <= left || bottom <= top) {
			throw new RangeError("App-launch source rectangle must intersect the viewport");
		}
		return { x: left, y: top, width: right - left, height: bottom - top };
	}

	private validSource(source: Readonly<AppLaunchSourceRect>): AppLaunchSourceRect {
		if (
			![source.x, source.y, source.width, source.height].every(Number.isFinite) ||
			source.width <= 0 ||
			source.height <= 0
		) {
			throw new RangeError("App-launch source rectangle must be finite and positive");
		}
		return { ...source };
	}

	private assertAlive() {
		if (this.destroyed) throw new Error("AppLaunchRenderer has been destroyed");
	}
}
