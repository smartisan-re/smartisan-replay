import {
	GlProgram,
	Mesh,
	MeshGeometry,
	RenderTexture,
	Shader,
	Texture,
	UniformGroup,
	type WebGLRenderer,
} from "pixi.js";
import type { LauncherApp } from "../domain/apps";
import { resolveLauncherIconSource, type ResolvedLauncherIconSource } from "../domain/icons";
import type { ThemeIconPresentation } from "../theme/contract";
import { CanvasOrdinaryIconShadowPass, type OrdinaryIconShadowPass } from "./ordinaryIconShadow";

const ICON_VERTEX = `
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
	vec3 worldPosition = uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
	gl_Position = vec4((uProjectionMatrix * worldPosition).xy, 0.0, 1.0);
	vUV = aUV;
	vColor = uWorldColorAlpha * uColor;
}
`;

const ICON_BLEND_CHANNELS = ["r", "g", "b"] as const;

function originalIconBlendGlslStatement(channel: (typeof ICON_BLEND_CHANNELS)[number]) {
	return `\tdiffuse.${channel} = (2.0 * uBlendColor - 1.0) * (sqrt(diffuse.${channel}) - diffuse.${channel}) + diffuse.${channel};`;
}

// Source: LauncherSmartisanNew `MaterialDef.E()` fragment source for
// `TextureBlendModularColorMaterial`. Constants supplies the same scalar for
// RGB; SceneNode modulation is applied after this nonlinear blend. Keeping the
// actual fragment generator public lets tests protect the shader consumed by
// WebGL rather than a disconnected JavaScript-only approximation.
export function originalIconBlendFragment() {
	return `
in vec2 vUV;
in vec4 vColor;

uniform sampler2D uTexture;
uniform float uBlendColor;

out vec4 finalColor;

void main(void) {
	vec4 diffuse = texture(uTexture, vUV);
${ICON_BLEND_CHANNELS.map(originalIconBlendGlslStatement).join("\n")}
	finalColor = diffuse * vColor;
}
`;
}

const ICON_FRAGMENT = originalIconBlendFragment();

export interface ThemeIconTextureResolver {
	sourceFor(app: Readonly<LauncherApp>): ResolvedLauncherIconSource;
	textureFor(app: Readonly<LauncherApp>): Texture;
}

/** GPU derivation boundary injected into the source/cache owner. */
export interface ThemeIconBlendPass {
	render(source: Texture): Texture;
	destroy(): void;
}

export function isNeutralIconBlend(blendColor: number) {
	return blendColor === 0.5;
}

/**
 * Owns icon-family resolution and the complete derived-texture transaction.
 * A real family URL already contains its ordinary shadow and goes straight to
 * optional theme blending. An `archive-default` source first passes through the
 * original family-shadow preprocessor, then the same blend. Source textures
 * remain owned by Pixi Assets; cached final textures are owned here, while a
 * shadow intermediate consumed by the blend pass is destroyed immediately.
 */
export class ThemeIconRenderer implements ThemeIconTextureResolver {
	private readonly derivedTextures = new Map<string, Texture>();
	private readonly presentation: Readonly<ThemeIconPresentation>;
	private readonly sourceTexture: (url: string) => Texture;
	private readonly shadowPass: OrdinaryIconShadowPass | undefined;
	private readonly blendPass: ThemeIconBlendPass | undefined;
	private destroyed = false;

	constructor(
		presentation: Readonly<ThemeIconPresentation>,
		sourceTexture: (url: string) => Texture,
		shadowPass?: OrdinaryIconShadowPass,
		blendPass?: ThemeIconBlendPass,
	) {
		if (presentation.familyFallback === "archive-default" && !shadowPass) {
			throw new RangeError("Archive-default theme icons require an ordinary shadow pass");
		}
		if (!isNeutralIconBlend(presentation.blendColor) && !blendPass) {
			throw new RangeError("Non-neutral theme icons require a GPU blend pass");
		}
		this.presentation = presentation;
		this.sourceTexture = sourceTexture;
		this.shadowPass = shadowPass;
		this.blendPass = blendPass;
	}

	sourceFor(app: Readonly<LauncherApp>) {
		return resolveLauncherIconSource(
			app,
			this.presentation.family,
			this.presentation.familyFallback,
		);
	}

	textureFor(app: Readonly<LauncherApp>) {
		if (this.destroyed) throw new Error("ThemeIconRenderer is destroyed");
		const { resolvedFamily, url } = this.sourceFor(app);
		const needsShadow = resolvedFamily === "archive-default";
		const needsBlend = !isNeutralIconBlend(this.presentation.blendColor);
		if (!needsShadow && !needsBlend) return this.sourceTexture(url);

		// A migrated family blob can legally reuse the same URL as its raw source.
		// Provenance is therefore part of the semantic cache key: a family blob
		// skips preprocessing, while `archive-default` must still synthesize it.
		const cacheKey = `${resolvedFamily}\0${url}`;
		const cached = this.derivedTextures.get(cacheKey);
		if (cached) return cached;
		const source = this.sourceTexture(url);
		let shadowed: Texture | undefined;
		try {
			if (needsShadow) {
				if (!this.shadowPass) throw new Error("Ordinary icon shadow pass is unavailable");
				shadowed = this.shadowPass.render(source, this.presentation.family);
			}
			const familyTexture = shadowed ?? source;
			if (!needsBlend) {
				this.derivedTextures.set(cacheKey, familyTexture);
				return familyTexture;
			}
			if (!this.blendPass) throw new Error("Theme icon GPU blend pass is unavailable");
			const derived = this.blendPass.render(familyTexture);
			shadowed?.destroy(true);
			shadowed = undefined;
			this.derivedTextures.set(cacheKey, derived);
			return derived;
		} catch (error) {
			shadowed?.destroy(true);
			throw error;
		}
	}

	destroy() {
		if (this.destroyed) return;
		this.destroyed = true;
		for (const texture of this.derivedTextures.values()) texture.destroy(true);
		this.derivedTextures.clear();
		this.blendPass?.destroy();
		this.shadowPass?.destroy();
	}
}

/**
 * Texture-only resolver for unit-level view construction. Production scenes
 * must use `createWebGlThemeIconRenderer`, which reconstructs missing families.
 */
export function createDirectThemeIconTextureResolver(
	presentation: Readonly<ThemeIconPresentation>,
): ThemeIconTextureResolver {
	return {
		sourceFor: (app) =>
			resolveLauncherIconSource(app, presentation.family, presentation.familyFallback),
		textureFor: (app) =>
			Texture.from(
				resolveLauncherIconSource(app, presentation.family, presentation.familyFallback).url,
			),
	};
}

/**
 * Pixi/WebGL implementation of one reusable modular-color pass. It owns only
 * its static Mesh/Shader/Geometry; each returned RenderTexture is transferred
 * to the scene-level ThemeIconRenderer cache.
 */
export class PixiThemeIconBlendPass implements ThemeIconBlendPass {
	private readonly renderer: WebGLRenderer;
	private readonly geometry: MeshGeometry;
	private readonly shader: Shader;
	private readonly mesh: Mesh<MeshGeometry, Shader>;
	private destroyed = false;

	constructor(renderer: WebGLRenderer, blendColor: number) {
		this.renderer = renderer;
		let geometry: MeshGeometry | undefined;
		let shader: Shader | undefined;
		let mesh: Mesh<MeshGeometry, Shader> | undefined;
		try {
			geometry = new MeshGeometry({
				positions: new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]),
				uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
				indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
			});
			const uniforms = new UniformGroup(
				{
					uBlendColor: { type: "f32", value: blendColor },
				},
				{ isStatic: true },
			);
			shader = new Shader({
				glProgram: GlProgram.from({
					name: "launcher-theme-icon-blend",
					vertex: ICON_VERTEX,
					fragment: ICON_FRAGMENT,
				}),
				resources: {
					iconUniforms: uniforms,
					uTexture: Texture.EMPTY.source,
					uSampler: Texture.EMPTY.source.style,
				},
			});
			mesh = new Mesh({ geometry, shader });
		} catch (error) {
			mesh?.destroy();
			shader?.destroy(true);
			geometry?.destroy(true);
			throw error;
		}
		if (!geometry || !shader || !mesh) {
			throw new Error("Theme icon blend pass resources were not constructed");
		}
		this.geometry = geometry;
		this.shader = shader;
		this.mesh = mesh;
	}

	render(source: Texture) {
		if (this.destroyed) throw new Error("Theme icon blend pass is destroyed");
		if (source.width <= 0 || source.height <= 0) {
			throw new RangeError("Theme icon source has invalid dimensions");
		}
		const derived = RenderTexture.create({
			width: source.width,
			height: source.height,
			resolution: 1,
		});
		let completed = false;
		try {
			this.shader.resources.uTexture = source.source;
			this.shader.resources.uSampler = source.source.style;
			this.mesh.texture = source;
			this.mesh.position.set(source.width / 2, source.height / 2);
			this.mesh.scale.set(source.width, source.height);
			this.renderer.render({ container: this.mesh, target: derived, clear: true });
			completed = true;
			return derived;
		} finally {
			// The archive-default path owns a synthesized family texture only until
			// this call returns. Detach it before ThemeIconRenderer destroys that
			// intermediate; otherwise Pixi invalidates this pass's BindGroup and the
			// next Bamboo icon cannot reuse the pass.
			this.mesh.texture = Texture.EMPTY;
			this.shader.resources.uTexture = Texture.EMPTY.source;
			this.shader.resources.uSampler = Texture.EMPTY.source.style;
			if (!completed) derived.destroy(true);
		}
	}

	destroy() {
		if (this.destroyed) return;
		this.destroyed = true;
		this.mesh.destroy();
		this.shader.destroy(true);
		this.geometry.destroy(true);
	}
}

/** Creates the scene-owned resolver plus the GPU pass required by its token. */
export function createWebGlThemeIconRenderer(
	renderer: WebGLRenderer,
	presentation: Readonly<ThemeIconPresentation>,
) {
	const shadowPass =
		presentation.familyFallback === "archive-default"
			? new CanvasOrdinaryIconShadowPass()
			: undefined;
	const blendPass = isNeutralIconBlend(presentation.blendColor)
		? undefined
		: new PixiThemeIconBlendPass(renderer, presentation.blendColor);
	try {
		return new ThemeIconRenderer(presentation, (url) => Texture.from(url), shadowPass, blendPass);
	} catch (error) {
		blendPass?.destroy();
		shadowPass?.destroy();
		throw error;
	}
}
