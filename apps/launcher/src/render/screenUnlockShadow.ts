import { GlProgram, Mesh, MeshGeometry, Shader, UniformGroup } from "pixi.js";
import type { ThemeRgba } from "../theme/contract";

export type ScreenUnlockShadowRamp = readonly [
	startEdge: number,
	startInner: number,
	endInner: number,
	endEdge: number,
];

export interface ScreenUnlockShadowEdges {
	readonly horizontal: ScreenUnlockShadowRamp;
	readonly vertical: ScreenUnlockShadowRamp;
}

/**
 * Resolves the four original Cell-neighbour shadow ramps from current world Z.
 *
 * Source: LauncherSmartisanNew `view/i0/h.java t()`. A neighbour casts into
 * this Cell only while its Z is greater; the normalized ramp width is exactly
 * `(neighbourZ - currentZ) / (cell_width * 3)`. Missing and lower neighbours
 * collapse their corresponding ramp to `[0,0]` or `[1,1]`.
 */
export function screenUnlockShadowEdges(
	depths: readonly number[],
	index: number,
	columns: number,
	cellWidth: number,
): ScreenUnlockShadowEdges {
	if (!Number.isInteger(index) || index < 0 || index >= depths.length) {
		throw new RangeError("Screen unlock shadow index is outside the depth grid");
	}
	if (!Number.isInteger(columns) || columns <= 0 || !Number.isFinite(cellWidth) || cellWidth <= 0) {
		throw new RangeError("Screen unlock shadow grid geometry must be positive");
	}
	const currentDepth = depths[index]!;
	if (!Number.isFinite(currentDepth) || depths.some((depth) => !Number.isFinite(depth))) {
		throw new RangeError("Screen unlock shadow depths must be finite");
	}
	const row = Math.floor(index / columns);
	const neighbourRamp = (neighbourIndex: number | undefined) => {
		if (neighbourIndex === undefined) return 0;
		return Math.max(0, (depths[neighbourIndex]! - currentDepth) / (cellWidth * 3));
	};
	const leftIndex = index % columns === 0 ? undefined : index - 1;
	const rightIndex =
		index % columns === columns - 1 || index + 1 >= depths.length ? undefined : index + 1;
	const topIndex = row === 0 ? undefined : index - columns;
	const bottomIndex = index + columns >= depths.length ? undefined : index + columns;
	const left = neighbourRamp(leftIndex);
	const right = neighbourRamp(rightIndex);
	const top = neighbourRamp(topIndex);
	const bottom = neighbourRamp(bottomIndex);

	return {
		horizontal: [0, left, 1 - right, 1],
		vertical: [0, top, 1 - bottom, 1],
	};
}

const SCREEN_UNLOCK_SHADOW_VERTEX = `
in vec2 aPosition;
in vec2 aUV;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;
uniform vec4 uWorldColorAlpha;
uniform vec4 uColor;

out vec2 vUV;
out float vWorldAlpha;

void main(void) {
	vec3 worldPosition = uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0);
	gl_Position = vec4((uProjectionMatrix * worldPosition).xy, 0.0, 1.0);
	vUV = aUV;
	// Cell unlock RGB modulation must not recolor its dedicated shadow material.
	vWorldAlpha = uWorldColorAlpha.a * uColor.a;
}
`;

/**
 * Formula-equivalent WebGL 2 port of LauncherSmartisanNew
 * `MaterialDef.g()` (`InnerShadowColorMaterial`). The original runtime always
 * writes `[1,0,0,1]` into both Alpha-range uniforms in `view/i0/h.java t()`;
 * they are constants here rather than configurable visual parameters.
 */
const SCREEN_UNLOCK_SHADOW_FRAGMENT = `
in vec2 vUV;
in float vWorldAlpha;

uniform vec4 uShadowColor;
uniform vec4 uInnerShadowSizeH;
uniform vec4 uInnerShadowSizeV;

out vec4 finalColor;

float createColor(
	float coordinate,
	float startEdge,
	float startInner,
	float endInner,
	float endEdge,
	float alphaStartEdge,
	float alphaStartInner,
	float alphaEndInner,
	float alphaEndEdge
) {
	float value = 0.0;
	if (
		(coordinate >= startEdge && coordinate <= startInner) ||
		(coordinate >= endInner && coordinate <= endEdge)
	) {
		float rangeStart;
		float rangeEnd;
		float alphaStart;
		float alphaEnd;
		if (coordinate >= startEdge && coordinate <= startInner) {
			rangeStart = startEdge;
			rangeEnd = startInner;
			alphaStart = alphaStartEdge;
			alphaEnd = alphaStartInner;
		} else {
			rangeStart = endInner;
			rangeEnd = endEdge;
			alphaStart = alphaEndInner;
			alphaEnd = alphaEndEdge;
		}
		if (rangeStart == 0.0 && rangeEnd == 0.0) {
			value = 0.0;
		} else {
			value = alphaStart +
				(alphaEnd - alphaStart) * (coordinate - rangeStart) / (rangeEnd - rangeStart);
		}
	} else {
		value = coordinate > startInner && coordinate < endInner ? 0.0 : 1.0;
	}
	return value;
}

void main(void) {
	const vec4 alphaRange = vec4(1.0, 0.0, 0.0, 1.0);
	float horizontal = createColor(
		vUV.x,
		uInnerShadowSizeH.x,
		uInnerShadowSizeH.y,
		uInnerShadowSizeH.z,
		uInnerShadowSizeH.w,
		alphaRange.x,
		alphaRange.y,
		alphaRange.z,
		alphaRange.w
	);
	float vertical = createColor(
		vUV.y,
		uInnerShadowSizeV.x,
		uInnerShadowSizeV.y,
		uInnerShadowSizeV.z,
		uInnerShadowSizeV.w,
		alphaRange.x,
		alphaRange.y,
		alphaRange.z,
		alphaRange.w
	);
	float alpha = uShadowColor.a * min(horizontal + vertical, 1.0) * vWorldAlpha;
	// Pixi normal blending consumes premultiplied RGBA. This preserves the
	// original material color/alpha result under Pixi's render-state contract.
	finalColor = vec4(uShadowColor.rgb * alpha, alpha);
}
`;

type ScreenUnlockShadowUniforms = UniformGroup<{
	uShadowColor: { type: "vec4<f32>"; value: Float32Array };
	uInnerShadowSizeH: { type: "vec4<f32>"; value: Float32Array };
	uInnerShadowSizeV: { type: "vec4<f32>"; value: Float32Array };
}>;

export class ScreenUnlockShadowView {
	readonly mesh: Mesh<MeshGeometry, Shader>;
	private readonly shader: Shader;
	private readonly uniforms: ScreenUnlockShadowUniforms;
	private readonly onDestroy: (view: ScreenUnlockShadowView) => void;
	private destroyed = false;

	constructor(
		mesh: Mesh<MeshGeometry, Shader>,
		shader: Shader,
		uniforms: ScreenUnlockShadowUniforms,
		onDestroy: (view: ScreenUnlockShadowView) => void,
	) {
		this.mesh = mesh;
		this.shader = shader;
		this.uniforms = uniforms;
		this.onDestroy = onDestroy;
		// Page trimming destroys the Pixi subtree directly. Keep the shader and
		// renderer registration tied to the Mesh lifetime instead of requiring
		// every page owner to duplicate effect-specific cleanup.
		this.mesh.once("destroyed", () => this.release());
	}

	update(edges: Readonly<ScreenUnlockShadowEdges>, visible: boolean) {
		if (this.destroyed) throw new Error("Screen unlock shadow view is destroyed");
		this.uniforms.uniforms.uInnerShadowSizeH.set(edges.horizontal);
		this.uniforms.uniforms.uInnerShadowSizeV.set(edges.vertical);
		this.uniforms.update();
		this.mesh.visible = visible;
	}

	destroy() {
		if (this.destroyed) return;
		this.mesh.removeFromParent();
		this.mesh.destroy();
		this.release();
	}

	private release() {
		if (this.destroyed) return;
		this.destroyed = true;
		this.onDestroy(this);
		this.shader.destroy(false);
	}
}

/**
 * Scene-level owner for the unlock-only shader program and unit geometry.
 * Each Cell keeps only the three uniforms that differ per slot; this renderer
 * is intentionally not a generic shadow/effect framework.
 */
export class ScreenUnlockShadowRenderer {
	private readonly geometry: MeshGeometry;
	private readonly program: GlProgram;
	private readonly views = new Set<ScreenUnlockShadowView>();
	private destroyed = false;

	constructor() {
		let geometry: MeshGeometry | undefined;
		let program: GlProgram | undefined;
		try {
			geometry = new MeshGeometry({
				positions: new Float32Array([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5]),
				uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]),
				indices: new Uint32Array([0, 1, 2, 0, 2, 3]),
			});
			program = new GlProgram({
				name: "launcher-screen-unlock-cell-inner-shadow",
				vertex: SCREEN_UNLOCK_SHADOW_VERTEX,
				fragment: SCREEN_UNLOCK_SHADOW_FRAGMENT,
			});
		} catch (error) {
			program?.destroy();
			geometry?.destroy(true);
			throw error;
		}
		this.geometry = geometry;
		this.program = program;
	}

	create(width: number, height: number, color: ThemeRgba) {
		if (this.destroyed) throw new Error("Screen unlock shadow renderer is destroyed");
		if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) {
			throw new RangeError("Screen unlock shadow dimensions must be positive");
		}

		let shader: Shader | undefined;
		let mesh: Mesh<MeshGeometry, Shader> | undefined;
		try {
			const uniforms = new UniformGroup(
				{
					uShadowColor: { type: "vec4<f32>", value: new Float32Array(color) },
					uInnerShadowSizeH: {
						type: "vec4<f32>",
						value: new Float32Array([0, 0, 1, 1]),
					},
					uInnerShadowSizeV: {
						type: "vec4<f32>",
						value: new Float32Array([0, 0, 1, 1]),
					},
				},
				{ isStatic: true },
			);
			shader = new Shader({
				glProgram: this.program,
				resources: { screenUnlockShadowUniforms: uniforms },
			});
			mesh = new Mesh({ geometry: this.geometry, shader });
			mesh.scale.set(width, height);
			mesh.visible = false;
			const view = new ScreenUnlockShadowView(mesh, shader, uniforms, (destroyedView) => {
				this.views.delete(destroyedView);
			});
			this.views.add(view);
			return view;
		} catch (error) {
			mesh?.destroy();
			shader?.destroy(false);
			throw error;
		}
	}

	destroy() {
		if (this.destroyed) return;
		this.destroyed = true;
		for (const view of this.views) view.destroy();
		this.geometry.destroy(true);
		this.program.destroy();
	}
}
