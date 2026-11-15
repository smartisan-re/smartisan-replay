import { Container, Mesh, MeshGeometry, Texture } from "pixi.js";
import type { PageMotionPageFrame, PageMotionSurfaceShadowFrame } from "../animation/pageMotion";
import { projectPlane, type PerspectiveCamera, type ProjectedQuad } from "./spatial";

type FoldShadowFrame = Extract<PageMotionSurfaceShadowFrame, { kind: "rotate-page-fold" }>;

/** Recovered from PageScrollShadowRotatePage: `float f9 = pageWidth * 0.08f`. */
export const ROTATE_PAGE_SHADOW_EXPANSION_RATIO = 0.08;

const INDICES = new Uint32Array([0, 1, 4, 4, 3, 0, 1, 2, 5, 5, 4, 1]);

interface FoldShadowGeometry {
	positions: Float32Array;
	uvs: Float32Array;
}

function average(a: number, b: number) {
	return (a + b) / 2;
}

function centerX(quad: Readonly<ProjectedQuad>) {
	return (quad.topLeft.x + quad.topRight.x + quad.bottomRight.x + quad.bottomLeft.x) / 4;
}

/**
 * Rebuilds the original six-vertex, four-triangle shadow surface from the two
 * projected page quads. The full APK texture spans both pages; its transparent
 * outer pixels fade through the recovered 8%-expanded perimeter.
 */
export function foldShadowGeometry(
	first: Readonly<ProjectedQuad>,
	second: Readonly<ProjectedQuad>,
	pageWidth: number,
): FoldShadowGeometry {
	const [left, right] = centerX(first) <= centerX(second) ? [first, second] : [second, first];
	const expansion = pageWidth * ROTATE_PAGE_SHADOW_EXPANSION_RATIO;
	const leftTop = { x: left.topLeft.x - expansion, y: left.topLeft.y - expansion };
	const middleTop = {
		x: average(left.topRight.x, right.topLeft.x),
		y: average(left.topRight.y, right.topLeft.y) - expansion,
	};
	const rightTop = { x: right.topRight.x + expansion, y: right.topRight.y - expansion };
	const leftBottom = { x: left.bottomLeft.x - expansion, y: left.bottomLeft.y + expansion };
	const middleBottom = {
		x: average(left.bottomRight.x, right.bottomLeft.x),
		y: average(left.bottomRight.y, right.bottomLeft.y) + expansion,
	};
	const rightBottom = {
		x: right.bottomRight.x + expansion,
		y: right.bottomRight.y + expansion,
	};
	const span = Math.max(Number.EPSILON, rightTop.x - leftTop.x);
	const middleU = Math.min(1, Math.max(0, (middleTop.x - leftTop.x) / span));

	return {
		positions: new Float32Array([
			leftTop.x,
			leftTop.y,
			middleTop.x,
			middleTop.y,
			rightTop.x,
			rightTop.y,
			leftBottom.x,
			leftBottom.y,
			middleBottom.x,
			middleBottom.y,
			rightBottom.x,
			rightBottom.y,
		]),
		uvs: new Float32Array([0, 0, middleU, 0, 1, 0, 0, 1, middleU, 1, 1, 1]),
	};
}

export class PageFoldShadowRenderer {
	private readonly geometry: MeshGeometry;
	private readonly mesh: Mesh;

	constructor(texture: Texture, layer: Container) {
		const geometry = new MeshGeometry({
			positions: new Float32Array(12),
			uvs: new Float32Array(12),
			indices: INDICES,
		});
		let mesh: Mesh | undefined;
		try {
			mesh = new Mesh({ geometry, texture });
			mesh.visible = false;
			layer.addChild(mesh);
		} catch (error) {
			mesh?.destroy();
			geometry.destroy(true);
			throw error;
		}
		this.geometry = geometry;
		this.mesh = mesh;
	}

	present(
		shadow: Readonly<FoldShadowFrame>,
		pages: readonly PageMotionPageFrame[],
		surface: Readonly<{ width: number; height: number }>,
		camera?: Readonly<PerspectiveCamera>,
	) {
		const first = pages.find(({ pageIndex }) => pageIndex === shadow.pageIndices[0]);
		const second = pages.find(({ pageIndex }) => pageIndex === shadow.pageIndices[1]);
		if (!first || !second || !first.visible || !second.visible) {
			throw new RangeError("Fold shadow requires two visible page frames");
		}
		const sampled = foldShadowGeometry(
			projectPlane(first.pose, surface, camera),
			projectPlane(second.pose, surface, camera),
			surface.width,
		);
		this.geometry.positions = sampled.positions;
		this.geometry.uvs = sampled.uvs;
		this.mesh.alpha = Math.min(first.alpha, second.alpha);
		this.mesh.zIndex = Math.min(first.renderOrder, second.renderOrder) - 0.5;
		this.mesh.visible = this.mesh.alpha > 0;
	}

	hide() {
		this.mesh.visible = false;
	}

	destroy() {
		this.mesh.destroy();
		this.geometry.destroy(true);
	}
}
