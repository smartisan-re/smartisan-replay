import {
	Container,
	GlProgram,
	Mesh,
	MeshGeometry,
	RenderTexture,
	Shader,
	Sprite,
	Texture,
	UniformGroup,
	type WebGLRenderer,
} from "pixi.js";
import type { DesktopLayout } from "../layout/design";
import type { LauncherViewportSize } from "../layout/design";
import {
	GAUSSIAN_VERTEX,
	gaussianPassStepsForTarget,
	gaussianSampleStatements,
} from "./gaussianBlur";

export interface LiveBackdropFrame {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

export function longPressGaussianTargetSize(layout: Readonly<DesktopLayout>) {
	const width = layout.mode.longPressGaussian.targetWidth;
	// Source: `CellGaussianPart.e()` truncates
	// `blur_width * cell_height / cell_width` to an integer.
	const height = Math.trunc((width * layout.cellHeight) / layout.cellWidth);
	return { width, height };
}

export function centeredLiveBackdropFrame(
	center: Readonly<{ x: number; y: number }>,
	size: Readonly<{ width: number; height: number }>,
): LiveBackdropFrame {
	return {
		x: center.x - size.width / 2,
		y: center.y - size.height / 2,
		width: size.width,
		height: size.height,
	};
}

function gaussianFragment(radius: number) {
	const samples = gaussianSampleStatements(
		radius,
		(offset) =>
			`clamp(uSourceFrame.xy + vUV * uSourceFrame.zw + uStep * float(${offset}), vec2(0.0), vec2(1.0))`,
	);
	return `
in vec2 vUV;

uniform sampler2D uTexture;
uniform vec4 uSourceFrame;
uniform vec2 uStep;

out vec4 finalColor;

void main(void) {
	vec4 sum = vec4(0.0);
	${samples}
	finalColor = vec4(sum.rgb, 1.0);
}
`;
}

export interface LiveDragBackdropRendererOptions {
	readonly renderer: WebGLRenderer;
	readonly baseSceneRoot: Container;
	readonly layout: Readonly<DesktopLayout>;
	readonly setDesignSpaceCapture: (active: boolean) => void;
}

interface LiveDragGpuResources {
	readonly sceneTexture: RenderTexture;
	readonly horizontalTarget: RenderTexture;
	readonly blurredTexture: RenderTexture;
	readonly snapshot: Sprite;
	readonly geometry: MeshGeometry;
	readonly shader: Shader;
	readonly mesh: Mesh<MeshGeometry, Shader>;
	readonly gaussianUniforms: UniformGroup;
	readonly sourceFrame: Float32Array;
	readonly step: Float32Array;
}

function createLiveDragGpuResources(
	renderer: WebGLRenderer,
	target: Readonly<{ width: number; height: number }>,
	radius: number,
	viewport: Readonly<LauncherViewportSize>,
): LiveDragGpuResources {
	let sceneTexture: RenderTexture | undefined;
	let horizontalTarget: RenderTexture | undefined;
	let blurredTexture: RenderTexture | undefined;
	let snapshot: Sprite | undefined;
	let geometry: MeshGeometry | undefined;
	let shader: Shader | undefined;
	let mesh: Mesh<MeshGeometry, Shader> | undefined;
	try {
		sceneTexture = RenderTexture.create({
			width: viewport.width,
			height: viewport.height,
			resolution: 1,
		});
		// Pixi 8 owns depth attachments on the RenderTarget associated with this
		// color texture. Configure it before the first render so the implicit target
		// keeps its normal TextureSource-driven disposal path.
		renderer.renderTarget.getRenderTarget(sceneTexture).depth = true;
		horizontalTarget = RenderTexture.create({ ...target, resolution: 1 });
		blurredTexture = RenderTexture.create({ ...target, resolution: 1 });
		snapshot = new Sprite(sceneTexture);
		snapshot.width = viewport.width;
		snapshot.height = viewport.height;
		snapshot.renderable = false;
		geometry = new MeshGeometry({
			positions: new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]),
			uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
			indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
		});
		const sourceFrame = new Float32Array([0, 0, 1, 1]);
		const step = new Float32Array(2);
		const gaussianUniforms = new UniformGroup(
			{
				uSourceFrame: { type: "vec4<f32>", value: sourceFrame },
				uStep: { type: "vec2<f32>", value: step },
			},
			{ isStatic: true },
		);
		shader = new Shader({
			glProgram: GlProgram.from({
				name: "launcher-live-drag-gaussian",
				vertex: GAUSSIAN_VERTEX,
				fragment: gaussianFragment(radius),
			}),
			resources: {
				gaussianUniforms,
				uTexture: sceneTexture.source,
				uSampler: sceneTexture.source.style,
			},
		});
		mesh = new Mesh({ geometry, shader });
		mesh.position.set(target.width / 2, target.height / 2);
		mesh.scale.set(target.width, target.height);
		return {
			sceneTexture,
			horizontalTarget,
			blurredTexture,
			snapshot,
			geometry,
			shader,
			mesh,
			gaussianUniforms,
			sourceFrame,
			step,
		};
	} catch (error) {
		mesh?.destroy();
		shader?.destroy(true);
		geometry?.destroy(true);
		snapshot?.destroy();
		horizontalTarget?.destroy(true);
		blurredTexture?.destroy(true);
		sceneTexture?.destroy(true);
		throw error;
	}
}

/**
 * Recreates the original textured Gaussian Cell long-press post layer.
 * `CellGaussianPart` promotes the dragged Cell to render queue 3, then
 * `GaussianBlurEffectMaterial.e()` reads `Constants.sCurrentRenderTarget`,
 * which contains the already rendered lower desktop layers. This renderer
 * keeps the same feedback-free boundary: it captures only `baseSceneRoot`,
 * never the drag or modal roots. Theme capabilities decide whether Aero or a
 * reconstructed textured Trans Cell uses it.
 */
export class LiveDragBackdropRenderer {
	readonly snapshot: Sprite;
	readonly blurredTexture: RenderTexture;
	private readonly renderer: WebGLRenderer;
	private readonly baseSceneRoot: Container;
	private readonly setDesignSpaceCapture: (active: boolean) => void;
	private readonly sceneTexture: RenderTexture;
	private readonly horizontalTarget: RenderTexture;
	private readonly geometry: MeshGeometry;
	private readonly shader: Shader;
	private readonly mesh: Mesh<MeshGeometry, Shader>;
	private readonly gaussianUniforms: UniformGroup;
	private readonly sourceFrame: Float32Array;
	private readonly step: Float32Array;
	private readonly passSteps: readonly Readonly<{ x: number; y: number }>[];
	private readonly viewport: Readonly<LauncherViewportSize>;
	private active = false;

	constructor(options: Readonly<LiveDragBackdropRendererOptions>) {
		this.renderer = options.renderer;
		this.baseSceneRoot = options.baseSceneRoot;
		this.setDesignSpaceCapture = options.setDesignSpaceCapture;
		this.viewport = options.layout.viewport;
		const target = longPressGaussianTargetSize(options.layout);
		const gaussian = options.layout.mode.longPressGaussian;
		const resources = createLiveDragGpuResources(
			this.renderer,
			target,
			gaussian.radius,
			this.viewport,
		);
		this.sceneTexture = resources.sceneTexture;
		this.horizontalTarget = resources.horizontalTarget;
		this.blurredTexture = resources.blurredTexture;
		this.snapshot = resources.snapshot;
		this.geometry = resources.geometry;
		this.shader = resources.shader;
		this.mesh = resources.mesh;
		this.gaussianUniforms = resources.gaussianUniforms;
		this.sourceFrame = resources.sourceFrame;
		this.step = resources.step;
		this.passSteps = gaussianPassStepsForTarget(
			this.viewport.width,
			this.viewport.height,
			target.width,
			target.height,
			gaussian.passPairs,
		);
	}

	setActive(active: boolean) {
		this.active = active;
		if (!active) this.restoreBaseScene();
	}

	/** Restores source ownership before other capture passes inspect the scene. */
	beginFrame() {
		if (this.active) this.restoreBaseScene();
	}

	prepare(frame: Readonly<LiveBackdropFrame>) {
		if (!this.active) return;
		this.restoreBaseScene();
		this.setDesignSpaceCapture(true);
		try {
			this.renderer.render({
				container: this.baseSceneRoot,
				target: this.sceneTexture,
				clear: true,
			});
		} finally {
			this.setDesignSpaceCapture(false);
		}
		this.renderGaussian(frame);
		this.baseSceneRoot.renderable = false;
		this.snapshot.renderable = true;
	}

	destroy() {
		this.restoreBaseScene();
		this.snapshot.removeFromParent();
		this.snapshot.destroy();
		this.mesh.destroy();
		this.shader.destroy(true);
		this.geometry.destroy(true);
		this.horizontalTarget.destroy(true);
		this.blurredTexture.destroy(true);
		this.sceneTexture.destroy(true);
	}

	private restoreBaseScene() {
		this.baseSceneRoot.renderable = true;
		this.snapshot.renderable = false;
	}

	private renderGaussian(frame: Readonly<LiveBackdropFrame>) {
		let source: Texture = this.sceneTexture;
		for (let index = 0; index < this.passSteps.length; index++) {
			const target = index % 2 === 0 ? this.horizontalTarget : this.blurredTexture;
			const passStep = this.passSteps[index]!;
			if (index === 0) {
				this.sourceFrame[0] = frame.x / this.viewport.width;
				this.sourceFrame[1] = frame.y / this.viewport.height;
				this.sourceFrame[2] = frame.width / this.viewport.width;
				this.sourceFrame[3] = frame.height / this.viewport.height;
			} else {
				this.sourceFrame.set([0, 0, 1, 1]);
			}
			this.step[0] = passStep.x;
			this.step[1] = passStep.y;
			this.gaussianUniforms.update();
			this.shader.resources.uTexture = source.source;
			this.shader.resources.uSampler = source.source.style;
			this.mesh.texture = source;
			this.renderer.render({ container: this.mesh, target, clear: true });
			source = target;
		}
		if (source !== this.blurredTexture) {
			throw new Error("Long-press Gaussian pipeline must end on the public texture");
		}
	}
}
