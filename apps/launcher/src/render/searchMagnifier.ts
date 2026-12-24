import {
	Container,
	GlProgram,
	Mesh,
	MeshGeometry,
	RenderTexture,
	Shader,
	Texture,
	UniformGroup,
	type WebGLRenderer,
} from "pixi.js";
import type { DesktopLayout, LauncherGridMode, LauncherViewportSize } from "../layout/design";
import original12MaskUrl from "../resources/magnify_mask_12@xxhdpi.png?url";
import original20MaskUrl from "../resources/magnify_mask_20@xxhdpi.png?url";

/** Only these two mask bitmaps exist in the 8.5.3 Launcher 1080p mode directories. */
export function originalSearchMagnifierMaskUrl(mode: LauncherGridMode) {
	if (mode === 12) return original12MaskUrl;
	if (mode === 20) return original20MaskUrl;
	return undefined;
}

/**
 * Source: 8.5.3 `Cell.q1()` (`view/i0/a.java`) samples a square centred on
 * the projected lens position, with half-width `(magnify_uv_radius / 2) / 1.2`.
 * The fixed 1.2 is original magnification, not a Web tuning control.
 */
export function searchMagnifierSceneFrame(
	center: Readonly<{ x: number; y: number }>,
	uvRadius: number,
	viewport: Readonly<LauncherViewportSize>,
) {
	const half = uvRadius / 2 / 1.2;
	return {
		x: (center.x - half) / viewport.width,
		y: (center.y - half) / viewport.height,
		width: (half * 2) / viewport.width,
		height: (half * 2) / viewport.height,
	};
}

/**
 * Source: 8.5.3 `Cell.q1()` hides the lens above Dock plus its mode margin.
 * Web coordinates must use the resolved Dock top: `initCellSize()` reserves
 * the navigation-bar inset, so viewport height minus Dock height is not the
 * point where the dragged page brick starts shrinking. The original margin
 * primes the lens under that brick before its Dock handoff reveals it.
 */
export function searchMagnifierVisibleAtY(y: number, layout: Readonly<DesktopLayout>) {
	return y >= layout.dockTop - layout.mode.searchMagnifier.bottomVisibilityMargin;
}

/**
 * Web adaptation for 9/16: 8.5.3 has the layout geometry but no corresponding
 * `magnify_mask.png`. The original 12/20 Alpha masks are circular; draw only
 * the missing circles at their own XML stencil/quad dimensions. Canvas edge
 * antialiasing is a browser rasterization choice, not a claimed ROM asset.
 */
function createMissingMask(layout: Readonly<DesktopLayout>) {
	const { uvRadius, stencilRadius } = layout.mode.searchMagnifier;
	const canvas = document.createElement("canvas");
	canvas.width = uvRadius;
	canvas.height = uvRadius;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("Search magnifier requires a 2D mask canvas");
	context.fillStyle = "#ffffff";
	context.beginPath();
	context.arc(uvRadius / 2, uvRadius / 2, stencilRadius, 0, Math.PI * 2);
	context.fill();
	return Texture.from(canvas);
}

const MAGNIFIER_VERTEX = `
in vec2 aPosition;
in vec2 aUV;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform vec4 uColor;
uniform vec4 uSceneFrame;

out vec2 vSceneUV;
out vec2 vMaskUV;
out float vWorldAlpha;

void main(void) {
	vec3 worldPosition = uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
	gl_Position = vec4((uProjectionMatrix * worldPosition).xy, 0.0, 1.0);
	vSceneUV = uSceneFrame.xy + aUV * uSceneFrame.zw;
	vMaskUV = aUV;
	vWorldAlpha = uWorldColorAlpha.a * uColor.a;
}
`;

/** Formula-equivalent port of 8.5.3 `MaterialDef.i()` / `MagnifyMaskMaterail`. */
const MAGNIFIER_FRAGMENT = `
in vec2 vSceneUV;
in vec2 vMaskUV;
in float vWorldAlpha;

uniform sampler2D uSceneTexture;
uniform sampler2D uMaskTexture;

out vec4 finalColor;

void main(void) {
	vec4 scene = texture(uSceneTexture, vSceneUV);
	float maskAlpha = texture(uMaskTexture, vMaskUV).a;
	// The original material multiplies the complete scene RGBA by mask Alpha;
	// Pixi's premultiplied normal blend needs the same RGB attenuation at edges.
	finalColor = scene * (maskAlpha * vWorldAlpha);
}
`;

export class SearchMagnifierView {
	readonly mesh: Mesh<MeshGeometry, Shader>;
	private readonly shader: Shader;
	private readonly uniforms: UniformGroup;
	private readonly frame: Float32Array;
	private readonly onDestroy: (view: SearchMagnifierView) => void;
	private destroyed = false;

	constructor(
		mesh: Mesh<MeshGeometry, Shader>,
		shader: Shader,
		uniforms: UniformGroup,
		frame: Float32Array,
		onDestroy: (view: SearchMagnifierView) => void,
	) {
		this.mesh = mesh;
		this.shader = shader;
		this.uniforms = uniforms;
		this.frame = frame;
		this.onDestroy = onDestroy;
	}

	setFrame(frame: Readonly<{ x: number; y: number; width: number; height: number }>) {
		this.frame[0] = frame.x;
		this.frame[1] = frame.y;
		this.frame[2] = frame.width;
		this.frame[3] = frame.height;
		this.uniforms.update();
	}

	destroy() {
		if (this.destroyed) return;
		this.destroyed = true;
		this.onDestroy(this);
		this.mesh.removeFromParent();
		this.mesh.destroy();
		this.shader.destroy(false);
	}
}

export interface SearchMagnifierRendererOptions {
	readonly renderer: WebGLRenderer;
	readonly baseSceneRoot: Container;
	readonly trashOverlayRoot: Container;
	readonly designRoot: Container;
	readonly layout: Readonly<DesktopLayout>;
	readonly setDesignSpaceCapture: (active: boolean) => void;
}

/**
 * Owns the search Cell's one-off render-target material. The source is the
 * already-rendered base desktop and the lower trash target, never just
 * wallpaper and never the dragged Cell itself. In 8.5.3 `TrashView.i()` draws
 * in queue 1 and `Cell.A()` places the magnifier in queue 3, so the target is
 * part of the lens source. Capture runs after page-motion preparation and
 * before the optional live-Gaussian pass takes ownership of `baseSceneRoot`.
 */
export class SearchMagnifierRenderer {
	private readonly renderer: WebGLRenderer;
	private readonly baseSceneRoot: Container;
	private readonly trashOverlayRoot: Container;
	private readonly designRoot: Container;
	private readonly layout: Readonly<DesktopLayout>;
	private readonly setDesignSpaceCapture: (active: boolean) => void;
	private readonly sceneTexture: RenderTexture;
	private readonly maskTexture: Texture;
	private readonly ownsMaskTexture: boolean;
	private readonly geometry: MeshGeometry;
	private readonly program: GlProgram;
	private readonly views = new Set<SearchMagnifierView>();
	private activeView: SearchMagnifierView | undefined;
	private destroyed = false;

	constructor(options: Readonly<SearchMagnifierRendererOptions>) {
		this.renderer = options.renderer;
		this.baseSceneRoot = options.baseSceneRoot;
		this.trashOverlayRoot = options.trashOverlayRoot;
		this.designRoot = options.designRoot;
		this.layout = options.layout;
		this.setDesignSpaceCapture = options.setDesignSpaceCapture;
		const originalUrl = originalSearchMagnifierMaskUrl(this.layout.mode.id);
		this.ownsMaskTexture = originalUrl === undefined;
		let sceneTexture: RenderTexture | undefined;
		let maskTexture: Texture | undefined;
		let geometry: MeshGeometry | undefined;
		let program: GlProgram | undefined;
		try {
			sceneTexture = RenderTexture.create({
				width: this.layout.viewport.width,
				height: this.layout.viewport.height,
				resolution: 1,
			});
			// Page transitions can use depth-tested surfaces inside the captured root.
			this.renderer.renderTarget.getRenderTarget(sceneTexture).depth = true;
			maskTexture = originalUrl ? Texture.from(originalUrl) : createMissingMask(this.layout);
			geometry = new MeshGeometry({
				positions: new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]),
				uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
				indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
			});
			program = new GlProgram({
				name: "launcher-search-magnifier",
				vertex: MAGNIFIER_VERTEX,
				fragment: MAGNIFIER_FRAGMENT,
			});
		} catch (error) {
			program?.destroy();
			geometry?.destroy(true);
			if (this.ownsMaskTexture) maskTexture?.destroy(true);
			sceneTexture?.destroy(true);
			throw error;
		}
		this.sceneTexture = sceneTexture;
		this.maskTexture = maskTexture;
		this.geometry = geometry;
		this.program = program;
	}

	create() {
		if (this.destroyed) throw new Error("Search magnifier renderer is destroyed");
		const frame = new Float32Array(4);
		let shader: Shader | undefined;
		let mesh: Mesh<MeshGeometry, Shader> | undefined;
		try {
			const uniforms = new UniformGroup(
				{ uSceneFrame: { type: "vec4<f32>", value: frame } },
				{ isStatic: true },
			);
			shader = new Shader({
				glProgram: this.program,
				resources: {
					searchMagnifierUniforms: uniforms,
					uSceneTexture: this.sceneTexture.source,
					uSceneSampler: this.sceneTexture.source.style,
					uMaskTexture: this.maskTexture.source,
					uMaskSampler: this.maskTexture.source.style,
				},
			});
			mesh = new Mesh({ geometry: this.geometry, shader });
			const { uvRadius, xOffset, yOffset } = this.layout.mode.searchMagnifier;
			mesh.position.set(xOffset, -yOffset);
			mesh.scale.set(uvRadius);
			mesh.visible = false;
			const view = new SearchMagnifierView(mesh, shader, uniforms, frame, (released) => {
				this.views.delete(released);
				if (this.activeView === released) this.activeView = undefined;
			});
			this.views.add(view);
			return view;
		} catch (error) {
			mesh?.destroy();
			shader?.destroy(false);
			throw error;
		}
	}

	prepare(view: SearchMagnifierView | undefined) {
		if (this.activeView && this.activeView !== view) this.activeView.mesh.visible = false;
		this.activeView = view;
		if (!view) return;
		const center = this.designRoot.toLocal(view.mesh.getGlobalPosition());
		if (!searchMagnifierVisibleAtY(center.y, this.layout)) {
			view.mesh.visible = false;
			return;
		}
		view.setFrame(
			searchMagnifierSceneFrame(
				center,
				this.layout.mode.searchMagnifier.uvRadius,
				this.layout.viewport,
			),
		);
		// Source: CellOnDock draws this material in render queue 3 during the
		// Dock pass. The Web Cell composites it behind both the optional page
		// brick and icon bitmap; the latter supplies the visible lens optics.
		// Never feed the previous frame's magnified image back into this capture.
		view.mesh.visible = false;
		try {
			this.setDesignSpaceCapture(true);
			this.renderer.render({
				container: this.baseSceneRoot,
				target: this.sceneTexture,
				clear: true,
			});
			if (this.trashOverlayRoot.visible) {
				this.renderer.render({
					container: this.trashOverlayRoot,
					target: this.sceneTexture,
					clear: false,
				});
			}
		} finally {
			this.setDesignSpaceCapture(false);
		}
		view.mesh.visible = true;
	}

	destroy() {
		if (this.destroyed) return;
		this.destroyed = true;
		for (const view of this.views) view.destroy();
		this.sceneTexture.destroy(true);
		if (this.ownsMaskTexture) this.maskTexture.destroy(true);
		this.geometry.destroy(true);
		this.program.destroy();
	}
}
