import {
	GlProgram,
	Matrix,
	Mesh,
	MeshGeometry,
	Rectangle,
	RenderTexture,
	Shader,
	Texture,
	UniformGroup,
	type WebGLRenderer,
} from "pixi.js";
import { DEFAULT_DESKTOP_LAYOUT, type LauncherViewportSize } from "../layout/design";
import type {
	ThemeGaussianBlur,
	ThemeBackdropReference,
	ThemeBackdropSpec,
	WallpaperThemeBackdrop,
} from "../theme/contract";
import {
	GAUSSIAN_VERTEX,
	gaussianSampleStatements,
	originalGaussianPassSteps,
} from "./gaussianBlur";
import { sampleTextureBrightness } from "./wallpaperTone";

function centeredCoverFrame(texture: Readonly<Texture>, width: number, height: number) {
	// Source: Launcher `b0/b.java b(Bitmap)` and
	// `a(theme.c, Bitmap)` center-crop the current wallpaper to the runtime
	// window ratio before scaling it to `window_width × window_height`.
	const sourceWidth = texture.width;
	const sourceHeight = texture.height;
	const targetRatio = width / height;
	const sourceRatio = sourceWidth / sourceHeight;
	if (sourceRatio > targetRatio) {
		const cropWidth = sourceHeight * targetRatio;
		return new Rectangle((sourceWidth - cropWidth) / 2, 0, cropWidth, sourceHeight);
	}
	const cropHeight = sourceWidth / targetRatio;
	return new Rectangle(0, (sourceHeight - cropHeight) / 2, sourceWidth, cropHeight);
}

function croppedTexture(texture: Readonly<Texture>, viewport: Readonly<LauncherViewportSize>) {
	return new Texture({
		source: texture.source,
		frame: centeredCoverFrame(texture, viewport.width, viewport.height),
	});
}

export function adaptiveBlackAmount(
	averageBrightness: number,
	tone: Readonly<Extract<WallpaperThemeBackdrop["tone"], { kind: "adaptive-black" }>>,
) {
	const inverse = 1 - Math.min(255, Math.max(0, averageBrightness)) / 256;
	return Math.min(tone.max, inverse * inverse * tone.quadratic + tone.base);
}

function averageBrightness(texture: Readonly<Texture>, viewport: Readonly<LauncherViewportSize>) {
	const frame = centeredCoverFrame(texture, viewport.width, viewport.height);
	return sampleTextureBrightness(texture, frame);
}

function grayTint(multiplier: number) {
	const channel = Math.round(Math.min(1, Math.max(0, multiplier)) * 255);
	return (channel << 16) | (channel << 8) | channel;
}

function gaussianFragment(radius: number) {
	const samples = gaussianSampleStatements(
		radius,
		(offset) =>
			`(uTextureMatrix * vec3(clamp(vUV + uStep * float(${offset}), vec2(0.0), vec2(1.0)), 1.0)).xy`,
	);
	return `
in vec2 vUV;

uniform sampler2D uTexture;
uniform mat3 uTextureMatrix;
uniform vec2 uStep;

out vec4 finalColor;

void main(void) {
	vec4 sum = vec4(0.0);
	${samples}
	finalColor = vec4(sum.rgb, 1.0);
}
`;
}

/**
 * Owns the wallpaper-derived textures for one immutable scene/theme lifetime.
 * Source: original MainView caches `t_blur_background`; it is regenerated when
 * wallpaper/theme/viewport changes, not on every Launcher frame.
 */
export class ThemeBackdropRenderer {
	readonly sceneTexture: Texture;
	readonly surfaceTexture: Texture | undefined;
	readonly backgroundBaseTint: number;
	private readonly ownedTextures: ReadonlyArray<
		Readonly<{ destroySource: boolean; texture: Texture }>
	>;
	private readonly viewport: Readonly<LauncherViewportSize>;

	constructor(
		spec: Readonly<ThemeBackdropSpec>,
		renderer: WebGLRenderer,
		viewport: Readonly<LauncherViewportSize> = DEFAULT_DESKTOP_LAYOUT.viewport,
	) {
		this.viewport = viewport;
		const source = Texture.from(spec.kind === "texture" ? spec.texture : spec.wallpaper);
		if (spec.kind === "texture") {
			this.sceneTexture = source;
			this.surfaceTexture = undefined;
			this.backgroundBaseTint = 0xffffff;
			this.ownedTextures = [];
			return;
		}

		const mappedSource =
			spec.mapping === "center-cover" ? croppedTexture(source, viewport) : source;
		const owned: Array<{ destroySource: boolean; texture: Texture }> = [];
		if (mappedSource !== source) owned.push({ destroySource: false, texture: mappedSource });
		try {
			const sceneTexture = this.resolveLayer(renderer, spec.scene, mappedSource, owned);
			const surfaceTexture =
				spec.surface?.kind === "scene"
					? sceneTexture
					: spec.surface
						? this.resolveLayer(renderer, spec.surface, mappedSource, owned)
						: undefined;
			this.sceneTexture = sceneTexture;
			this.surfaceTexture = surfaceTexture;
			this.backgroundBaseTint =
				spec.tone.kind === "adaptive-black"
					? grayTint(1 - adaptiveBlackAmount(averageBrightness(source, viewport), spec.tone))
					: 0xffffff;
			this.ownedTextures = owned;
		} catch (error) {
			for (const entry of owned.reverse()) entry.texture.destroy(entry.destroySource);
			throw error;
		}
	}

	resolveBackdrop(reference: Readonly<ThemeBackdropReference>) {
		if (reference.kind === "texture") return Texture.from(reference.texture);
		const texture = this.resolveOutput(reference.output);
		if (!texture) throw new Error(`Theme backdrop output ${reference.output} is unavailable`);
		return texture;
	}

	resolveOutput(output: "scene" | "surface") {
		return output === "scene" ? this.sceneTexture : this.surfaceTexture;
	}

	destroy() {
		for (const entry of [...this.ownedTextures].reverse()) {
			entry.texture.destroy(entry.destroySource);
		}
	}

	private resolveLayer(
		renderer: WebGLRenderer,
		layer: Readonly<WallpaperThemeBackdrop["scene"]>,
		source: Texture,
		owned: Array<{ destroySource: boolean; texture: Texture }>,
	) {
		if (layer.kind === "source") return source;
		const texture = this.createBlurredWallpaper(renderer, layer.blur, source);
		owned.push({ destroySource: true, texture });
		return texture;
	}

	private createBlurredWallpaper(
		renderer: WebGLRenderer,
		blur: Readonly<ThemeGaussianBlur>,
		backgroundTexture: Texture,
	) {
		const width = this.viewport.width / blur.downsample;
		const height = this.viewport.height / blur.downsample;
		let horizontalTarget: RenderTexture | undefined;
		let verticalTarget: RenderTexture | undefined;
		let geometry: MeshGeometry | undefined;
		let shader: Shader | undefined;
		let mesh: Mesh<MeshGeometry, Shader> | undefined;
		let completed = false;
		try {
			horizontalTarget = RenderTexture.create({ width, height, resolution: 1 });
			verticalTarget = RenderTexture.create({ width, height, resolution: 1 });
			geometry = new MeshGeometry({
				positions: new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]),
				uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
				indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
			});
			const textureMatrix = new Matrix();
			const step = new Float32Array(2);
			const textureUniforms = new UniformGroup(
				{ uTextureMatrix: { type: "mat3x3<f32>", value: textureMatrix } },
				{ isStatic: true },
			);
			const blurUniforms = new UniformGroup(
				{ uStep: { type: "vec2<f32>", value: step } },
				{ isStatic: true },
			);
			shader = new Shader({
				glProgram: GlProgram.from({
					name: "launcher-original-gaussian-blur",
					vertex: GAUSSIAN_VERTEX,
					fragment: gaussianFragment(blur.radius),
				}),
				resources: {
					textureUniforms,
					blurUniforms,
					uTexture: backgroundTexture.source,
					uSampler: backgroundTexture.source.style,
				},
			});
			mesh = new Mesh({ geometry, shader, texture: backgroundTexture });
			mesh.position.set(width / 2, height / 2);
			mesh.scale.set(width, height);
			let source: Texture = backgroundTexture;
			const steps = originalGaussianPassSteps(
				this.viewport.width,
				this.viewport.height,
				blur.downsample,
				blur.passes,
			);
			for (let index = 0; index < steps.length; index++) {
				const target = index % 2 === 0 ? horizontalTarget : verticalTarget;
				const passStep = steps[index]!;
				textureMatrix.copyFrom(source.textureMatrix.mapCoord);
				step[0] = passStep.x;
				step[1] = passStep.y;
				textureUniforms.update();
				blurUniforms.update();
				shader.resources.uTexture = source.source;
				shader.resources.uSampler = source.source.style;
				mesh.texture = source;
				renderer.render({ container: mesh, target, clear: true });
				source = target;
			}
			completed = true;
			return verticalTarget;
		} finally {
			mesh?.destroy();
			shader?.destroy(true);
			geometry?.destroy(true);
			horizontalTarget?.destroy(true);
			if (!completed) verticalTarget?.destroy(true);
		}
	}
}
