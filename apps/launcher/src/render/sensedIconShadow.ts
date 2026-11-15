import { Container, GlProgram, Mesh, MeshGeometry, Shader, Texture, UniformGroup } from "pixi.js";
import {
	ORIGINAL_SENSED_ICON_SHADOW,
	type SensedIconShadowFrame,
	sensedIconShadowLayers,
	sensedIconShadowProfile,
} from "../animation/sensedIconShadow";
import { DEFAULT_DESKTOP_LAYOUT, type LauncherViewportSize } from "../layout/design";
import folderMaskUrl from "./assets/sensed-shadow-folder.png?url";
import type { ProjectiveSurfaceBounds } from "./projectiveSurface";
import { skiaBlurAlpha } from "./skiaBoxBlur";
import {
	browserTextureCanvasFactory,
	createTextureCanvas,
	drawTextureToCanvas,
	type TextureCanvasFactory,
} from "./textureCanvas";

export const SENSED_ICON_SHADOW_FOLDER_MASK_URL = folderMaskUrl;

/**
 * Web/SMEngine projection calibration, kept at the render-backend boundary.
 *
 * Source: real-device comparison supplied on 2026-08-21. With the original
 * "other weather" layer plan and the reported upright-phone posture, the Web
 * result matched the device when the shader uniform was 8.0; feeding the
 * recovered profile value 1.2 directly was visibly too short. The 8.5.3 Java,
 * smali, mesh UVs and `MaterialDef.k()` shader expose no production override
 * that explains this difference, while the decompiled 7.2 package exposes no
 * corresponding shader/profile symbols. Keep this as one explicit backend
 * scale instead of presenting the debug-only `DataDumpReceiver` value as a
 * Launcher setting. Scaling the ROM's 1.2/1.35 values preserves their original
 * relative weather difference.
 */
export const SENSED_ICON_SHADOW_WEB_PROJECTION_SCALE =
	8 / sensedIconShadowProfile("other").lengthFactor;

export function sensedIconShadowUniformLengthFactor(sourceLengthFactor: number) {
	return sourceLengthFactor * SENSED_ICON_SHADOW_WEB_PROJECTION_SCALE;
}

const SENSED_ICON_SHADOW_VERTEX = `
in vec2 aPosition;
in vec2 aUV;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform vec4 uColor;
uniform vec4 uRenderToDesign;

out vec2 vUV;
out vec2 vDesignPosition;
out float vWorldAlpha;

void main(void) {
	vec3 renderPosition = uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
	gl_Position = vec4((uProjectionMatrix * renderPosition).xy, 0.0, 1.0);
	vUV = aUV;
	vDesignPosition = renderPosition.xy * uRenderToDesign.xy + uRenderToDesign.zw;
	vWorldAlpha = uWorldColorAlpha.a * uColor.a;
}
`;

/**
 * Formula-equivalent WebGL 2 port of LauncherSmartisanNew
 * `MaterialDef.k()` (`MutiTexMaterial`). Pixi UV Y grows downward, so only
 * the sampled Y offset is inverted relative to the original OpenGL UV space;
 * plane/light coordinates remain in the active device profile's bottom-up
 * logical viewport; the current original profile resolves that viewport to
 * 1080×2340.
 */
const SENSED_ICON_SHADOW_FRAGMENT = `
in vec2 vUV;
in vec2 vDesignPosition;
in float vWorldAlpha;

uniform sampler2D uShadowTexture1;
uniform sampler2D uShadowTexture2;
uniform sampler2D uShadowTexture3;
uniform sampler2D uShadowTexture4;
uniform sampler2D uShadowTexture5;
uniform sampler2D uShadowTexture6;
uniform sampler2D uShadowTexture7;
uniform sampler2D uShadowTexture8;
uniform vec3 uLightLoc;
uniform float uShadowLengthFactor;
uniform float uShadowOpacityFactor;
uniform float uDesignHeight;
uniform vec4 uShadowFactor1;
uniform vec4 uShadowFactor2;
uniform vec4 uShadowFactor3;
uniform vec4 uShadowFactor4;

out vec4 finalColor;

vec2 sfsOffset(vec3 lightPos, vec3 planePos, float distance) {
	float rDist2D = sqrt(
		pow(lightPos.x - planePos.x, 2.0) +
		pow(lightPos.y - planePos.y, 2.0)
	);
	float length2Icon = length(lightPos - planePos);
	float cosTheta = rDist2D / length2Icon;
	float cosBeta = lightPos.x / rDist2D;
	float sinBeta = lightPos.y / rDist2D;
	float planarLength = distance / 1000.0 * cosTheta;
	vec2 originalOffset = vec2(planarLength * cosBeta, planarLength * sinBeta);
	return vec2(originalOffset.x, -originalOffset.y);
}

void main(void) {
	vec3 planePosition = vec3(vDesignPosition.x, uDesignHeight - vDesignPosition.y, 0.0);
	float lengthFactor = uShadowLengthFactor;
	vec4 sample1 = texture(
		uShadowTexture1,
		vUV + sfsOffset(uLightLoc, planePosition, uShadowFactor1.x * lengthFactor)
	);
	vec4 sample2 = texture(
		uShadowTexture2,
		vUV + sfsOffset(uLightLoc, planePosition, uShadowFactor1.y * lengthFactor)
	);
	vec4 sample3 = texture(
		uShadowTexture3,
		vUV + sfsOffset(uLightLoc, planePosition, uShadowFactor1.z * lengthFactor)
	);
	vec4 sample4 = texture(
		uShadowTexture4,
		vUV + sfsOffset(uLightLoc, planePosition, uShadowFactor1.w * lengthFactor)
	);
	vec4 sample5 = texture(
		uShadowTexture5,
		vUV + sfsOffset(uLightLoc, planePosition, uShadowFactor2.x * lengthFactor)
	);
	vec4 sample6 = texture(
		uShadowTexture6,
		vUV + sfsOffset(uLightLoc, planePosition, uShadowFactor2.y * lengthFactor)
	);
	vec4 sample7 = texture(
		uShadowTexture7,
		vUV + sfsOffset(uLightLoc, planePosition, uShadowFactor2.z * lengthFactor)
	);
	vec4 sample8 = texture(
		uShadowTexture8,
		vUV + sfsOffset(uLightLoc, planePosition, uShadowFactor2.w * lengthFactor)
	);

	float alpha = (
		sample1.a * uShadowFactor3.x +
		sample2.a * uShadowFactor3.y +
		sample3.a * uShadowFactor3.z +
		sample4.a * uShadowFactor3.w +
		sample5.a * uShadowFactor4.x +
		sample6.a * uShadowFactor4.y +
		sample7.a * uShadowFactor4.z +
		sample8.a * uShadowFactor4.w
	) * uShadowOpacityFactor * vWorldAlpha;
	// Generated masks are black Alpha textures. Pixi normal blending consumes
	// premultiplied RGBA, for which black remains zero in every RGB channel.
	finalColor = vec4(0.0, 0.0, 0.0, alpha);
}
`;

type SensedIconShadowUniforms = UniformGroup<{
	uLightLoc: { type: "vec3<f32>"; value: Float32Array };
	uShadowLengthFactor: { type: "f32"; value: number };
	uShadowOpacityFactor: { type: "f32"; value: number };
	uDesignHeight: { type: "f32"; value: number };
	uShadowFactor1: { type: "vec4<f32>"; value: Float32Array };
	uShadowFactor2: { type: "vec4<f32>"; value: Float32Array };
	uShadowFactor3: { type: "vec4<f32>"; value: Float32Array };
	uShadowFactor4: { type: "vec4<f32>"; value: Float32Array };
	uRenderToDesign: { type: "vec4<f32>"; value: Float32Array };
}>;

type ShadowTextureSet = readonly [
	Texture,
	Texture,
	Texture,
	Texture,
	Texture,
	Texture,
	Texture,
	Texture,
];

function createSensedShadowMasks(
	source: Texture,
	createCanvas: TextureCanvasFactory,
): ShadowTextureSet {
	if (source.width <= 0 || source.height <= 0) {
		throw new RangeError("Sensed icon-shadow source has invalid dimensions");
	}
	const { textureCanvasSize, textureSourceInset, textureSourceSize, textureBlurRadii } =
		ORIGINAL_SENSED_ICON_SHADOW;
	const alphaMask = createTextureCanvas(createCanvas, textureCanvasSize);
	drawTextureToCanvas(
		alphaMask.context,
		source,
		textureSourceInset,
		textureSourceInset,
		textureSourceSize,
		textureSourceSize,
	);
	const sourcePixels = alphaMask.context.getImageData(
		0,
		0,
		textureCanvasSize,
		textureCanvasSize,
	).data;
	const sourceAlpha = new Uint8ClampedArray(textureCanvasSize * textureCanvasSize);
	for (let index = 0; index < sourceAlpha.length; index++) {
		sourceAlpha[index] = sourcePixels[index * 4 + 3] ?? 0;
	}

	const textureByRadius = new Map<number, Texture>();
	try {
		const textures = textureBlurRadii.map((radius) => {
			const existing = textureByRadius.get(radius);
			if (existing) return existing;
			const blurred = createTextureCanvas(createCanvas, textureCanvasSize);
			const blurredAlpha = skiaBlurAlpha(sourceAlpha, textureCanvasSize, textureCanvasSize, radius);
			const imageData = blurred.context.createImageData(textureCanvasSize, textureCanvasSize);
			for (let index = 0; index < blurredAlpha.length; index++) {
				imageData.data[index * 4 + 3] = blurredAlpha[index] ?? 0;
			}
			blurred.context.putImageData(imageData, 0, 0);
			const texture = Texture.from(blurred.canvas);
			textureByRadius.set(radius, texture);
			return texture;
		});
		return textures as unknown as ShadowTextureSet;
	} catch (error) {
		for (const texture of textureByRadius.values()) texture.destroy(true);
		throw error;
	}
}

function textureResources(texture: Texture, index: number) {
	return {
		[`uShadowTexture${index}`]: texture.source,
		[`uShadowSampler${index}`]: texture.source.style,
	};
}

export class SensedIconShadowView {
	readonly root: Container;
	private readonly mesh: Mesh<MeshGeometry, Shader>;
	private readonly shader: Shader;
	private readonly iconSizeWithShadow: number;
	private readonly onDestroy: (view: SensedIconShadowView) => void;
	private destroyed = false;

	constructor(
		root: Container,
		mesh: Mesh<MeshGeometry, Shader>,
		shader: Shader,
		iconSizeWithShadow: number,
		onDestroy: (view: SensedIconShadowView) => void,
	) {
		this.root = root;
		this.mesh = mesh;
		this.shader = shader;
		this.iconSizeWithShadow = iconSizeWithShadow;
		this.onDestroy = onDestroy;
		this.root.once("destroyed", () => this.release());
	}

	apply(frame: Readonly<SensedIconShadowFrame>, masks?: ShadowTextureSet) {
		if (this.destroyed) throw new Error("Sensed icon-shadow view is destroyed");
		// Source: `Cell.v()` writes the World/Scene offset `(0, 10)` while the
		// icon uses `icon_offset_y=8`. SMEngine's local Y axis points upward;
		// Pixi's points downward, just as `cellView` already accounts for when it
		// writes `-iconOffsetY`. Keeping this conversion at the render boundary
		// preserves the original 2px centre delta instead of turning it into an
		// always-downward 18px displacement that masks posture-driven projection.
		this.root.position.set(frame.profile.nodeOffset.x, -frame.profile.nodeOffset.y);
		this.mesh.scale.set(this.iconSizeWithShadow * frame.profile.nodeScale);
		this.root.visible = frame.enabled;
		if (!frame.enabled) return;
		if (!masks) throw new Error("Enabled sensed icon shadow requires generated masks");
		sensedIconShadowLayers(frame.profile).forEach((layer, slotIndex) => {
			const texture = masks[layer.textureIndex - 1];
			if (!texture) throw new RangeError(`Missing sensed shadow texture ${layer.textureIndex}`);
			Object.assign(this.shader.resources, textureResources(texture, slotIndex + 1));
		});
	}

	setIconScale(scale: number) {
		if (!Number.isFinite(scale) || scale < 0) {
			throw new RangeError("Sensed icon-shadow scale must be finite and non-negative");
		}
		this.root.scale.set(scale);
	}

	destroy() {
		if (this.destroyed) return;
		this.root.removeFromParent();
		this.root.destroy({ children: true });
		this.release();
	}

	private release() {
		if (this.destroyed) return;
		this.destroyed = true;
		this.onDestroy(this);
		this.shader.destroy(false);
	}
}

export interface SensedIconShadowSource {
	readonly key: string;
	readonly texture: Texture;
}

export type SensedIconShadowViewUpdate = "none" | "visibility" | "profile";

/**
 * Shared light/Alpha uniforms do not require touching any Cell resource. A
 * per-Cell update is only needed when visibility changes or an enabled weather
 * profile selects a different ordered mask set.
 */
export function sensedIconShadowViewUpdate(
	previous: Readonly<SensedIconShadowFrame>,
	next: Readonly<SensedIconShadowFrame>,
): SensedIconShadowViewUpdate {
	if (previous.enabled !== next.enabled) return next.enabled ? "profile" : "visibility";
	if (next.enabled && previous.profile !== next.profile) return "profile";
	return "none";
}

/**
 * Scene-level owner of the original eight-texture fake-shadow material.
 * Sensor simulation is resolved outside this class; it receives one immutable
 * frame and shares only its global light/profile uniforms across Cell views.
 */
export class SensedIconShadowRenderer {
	private readonly geometry: MeshGeometry;
	private readonly program: GlProgram;
	private readonly uniforms: SensedIconShadowUniforms;
	private readonly createCanvas: TextureCanvasFactory;
	private readonly views = new Set<SensedIconShadowView>();
	private readonly viewSources = new Map<SensedIconShadowView, SensedIconShadowSource>();
	private readonly maskCache = new Map<string, ShadowTextureSet>();
	private readonly lightPosition = new Float32Array(3);
	private readonly distances1 = new Float32Array(4);
	private readonly distances2 = new Float32Array(4);
	private readonly opacities1 = new Float32Array(4);
	private readonly opacities2 = new Float32Array(4);
	private readonly renderToDesign = new Float32Array([1, 1, 0, 0]);
	private readonly normalRenderToDesign = new Float32Array([1, 1, 0, 0]);
	private frame: SensedIconShadowFrame;
	private destroyed = false;

	constructor(
		initialFrame: Readonly<SensedIconShadowFrame>,
		createCanvas: TextureCanvasFactory = browserTextureCanvasFactory,
		viewport: Readonly<LauncherViewportSize> = DEFAULT_DESKTOP_LAYOUT.viewport,
	) {
		this.frame = initialFrame;
		this.createCanvas = createCanvas;
		let geometry: MeshGeometry | undefined;
		let program: GlProgram | undefined;
		let uniforms: SensedIconShadowUniforms | undefined;
		try {
			geometry = new MeshGeometry({
				positions: new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]),
				uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
				indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
			});
			program = new GlProgram({
				name: "launcher-sensed-icon-shadow",
				vertex: SENSED_ICON_SHADOW_VERTEX,
				fragment: SENSED_ICON_SHADOW_FRAGMENT,
			});
			uniforms = new UniformGroup(
				{
					uLightLoc: { type: "vec3<f32>", value: this.lightPosition },
					uShadowLengthFactor: {
						type: "f32",
						value: sensedIconShadowUniformLengthFactor(initialFrame.lengthFactor),
					},
					uShadowOpacityFactor: { type: "f32", value: initialFrame.opacityFactor },
					uDesignHeight: { type: "f32", value: viewport.height },
					uShadowFactor1: { type: "vec4<f32>", value: this.distances1 },
					uShadowFactor2: { type: "vec4<f32>", value: this.distances2 },
					uShadowFactor3: { type: "vec4<f32>", value: this.opacities1 },
					uShadowFactor4: { type: "vec4<f32>", value: this.opacities2 },
					uRenderToDesign: { type: "vec4<f32>", value: this.renderToDesign },
				},
				{ isStatic: true },
			);
		} catch (error) {
			program?.destroy();
			geometry?.destroy(true);
			throw error;
		}
		this.geometry = geometry;
		this.program = program;
		this.uniforms = uniforms;
		this.writeFrameUniforms(initialFrame, true);
	}

	/** Pre-generates one source's fixed mask family without creating a Cell view. */
	prepare(source: Readonly<SensedIconShadowSource>) {
		if (this.destroyed) throw new Error("Sensed icon-shadow renderer is destroyed");
		if (!source.key) throw new RangeError("Sensed icon-shadow source key is required");
		this.masksFor(source);
	}

	create(source: Readonly<SensedIconShadowSource>, iconSizeWithShadow: number) {
		if (this.destroyed) throw new Error("Sensed icon-shadow renderer is destroyed");
		if (!source.key || !Number.isFinite(iconSizeWithShadow) || iconSizeWithShadow <= 0) {
			throw new RangeError("Sensed icon-shadow Cell source and size are required");
		}
		let shader: Shader | undefined;
		let mesh: Mesh<MeshGeometry, Shader> | undefined;
		let root: Container | undefined;
		let view: SensedIconShadowView | undefined;
		try {
			const emptyResources = Object.fromEntries(
				Array.from({ length: 8 }, (_, index) =>
					Object.entries(textureResources(Texture.EMPTY, index + 1)),
				).flat(),
			);
			shader = new Shader({
				glProgram: this.program,
				resources: { sensedIconShadowUniforms: this.uniforms, ...emptyResources },
			});
			mesh = new Mesh({ geometry: this.geometry, shader });
			root = new Container();
			root.addChild(mesh);
			view = new SensedIconShadowView(root, mesh, shader, iconSizeWithShadow, (released) => {
				this.views.delete(released);
				this.viewSources.delete(released);
			});
			this.views.add(view);
			this.viewSources.set(view, source);
			view.apply(this.frame, this.frame.enabled ? this.masksFor(source) : undefined);
			return view;
		} catch (error) {
			if (view) view.destroy();
			else {
				if (root) root.destroy({ children: true });
				else mesh?.destroy();
				shader?.destroy(false);
			}
			throw error;
		}
	}

	apply(frame: Readonly<SensedIconShadowFrame>) {
		if (this.destroyed) throw new Error("Sensed icon-shadow renderer is destroyed");
		const viewUpdate = sensedIconShadowViewUpdate(this.frame, frame);
		const profileChanged = this.frame.profile !== frame.profile;
		this.frame = frame;
		this.writeFrameUniforms(frame, profileChanged);
		if (viewUpdate === "none") return;
		for (const view of this.views) {
			if (viewUpdate === "visibility") {
				view.apply(frame);
				continue;
			}
			const source = this.viewSources.get(view);
			if (!source) throw new Error("Sensed icon-shadow view lost its source");
			view.apply(frame, this.masksFor(source));
		}
	}

	setViewportTransform(transform: Readonly<{ x: number; y: number; scale: number }>) {
		if (!Number.isFinite(transform.scale) || transform.scale <= 0) {
			throw new RangeError("Sensed icon-shadow viewport scale must be positive");
		}
		this.normalRenderToDesign.set([
			1 / transform.scale,
			1 / transform.scale,
			-transform.x / transform.scale,
			-transform.y / transform.scale,
		]);
		this.setRenderToDesign(this.normalRenderToDesign);
	}

	/** Cropped design-space captures add their original screen origin back. */
	setDesignSpaceCapture(
		active: boolean,
		origin: Readonly<{ x: number; y: number }> = { x: 0, y: 0 },
	) {
		this.setRenderToDesign(active ? [1, 1, origin.x, origin.y] : this.normalRenderToDesign);
	}

	/** Page captures translate the common page-surface bounds to RenderTexture origin. */
	setProjectiveCapture(active: boolean, bounds: Readonly<ProjectiveSurfaceBounds>) {
		this.setRenderToDesign(active ? [1, 1, bounds.x, bounds.y] : this.normalRenderToDesign);
	}

	destroy() {
		if (this.destroyed) return;
		this.destroyed = true;
		for (const view of this.views) view.destroy();
		for (const textures of this.maskCache.values()) {
			for (const texture of new Set(textures)) texture.destroy(true);
		}
		this.maskCache.clear();
		this.geometry.destroy(true);
		this.program.destroy();
	}

	private masksFor(source: Readonly<SensedIconShadowSource>) {
		let masks = this.maskCache.get(source.key);
		if (!masks) {
			masks = createSensedShadowMasks(source.texture, this.createCanvas);
			this.maskCache.set(source.key, masks);
		}
		return masks;
	}

	private writeFrameUniforms(frame: Readonly<SensedIconShadowFrame>, profileChanged: boolean) {
		this.lightPosition.set([frame.lightPosition.x, frame.lightPosition.y, frame.lightPosition.z]);
		if (profileChanged) {
			const layers = sensedIconShadowLayers(frame.profile);
			this.distances1.set(layers.slice(0, 4).map(({ distance }) => distance));
			this.distances2.set(layers.slice(4, 8).map(({ distance }) => distance));
			this.opacities1.set(layers.slice(0, 4).map(({ opacityWeight }) => opacityWeight));
			this.opacities2.set(layers.slice(4, 8).map(({ opacityWeight }) => opacityWeight));
		}
		this.uniforms.uniforms.uShadowLengthFactor = sensedIconShadowUniformLengthFactor(
			frame.lengthFactor,
		);
		this.uniforms.uniforms.uShadowOpacityFactor = frame.opacityFactor;
		this.uniforms.update();
	}

	private setRenderToDesign(values: ArrayLike<number>) {
		this.renderToDesign.set(values);
		this.uniforms.update();
	}
}
