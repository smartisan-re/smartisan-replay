import { Container, Mesh, MeshGeometry, Texture } from "pixi.js";
import type { PageMotionSlot, PageMotionSurfaceShadowFrame } from "../animation/pageMotion";
import { LAUNCHER_CAMERA, type PerspectiveCamera } from "./spatial";

type LouverShadowFrame = Extract<PageMotionSurfaceShadowFrame, { kind: "louver-columns" }>;

// Source: `PageScrollShadowLouver.k.a()` constructs 60 two-degree samples.
const ORIGINAL_SAMPLE_COUNT = 60;
const PRISM_FACE_ANGLE = (Math.PI * 2) / 3;
// Source: `PageScrollShadowLouver.k.b()` expands all four sides by width * 0.18.
const SHADOW_EXPANSION_RATIO = 0.18;
// Source: `DrawMultiTimesMaterial` consumes one 12-index segment per sample.
const INDICES = new Uint32Array([0, 1, 4, 4, 3, 0, 1, 2, 5, 5, 4, 1]);

interface Point2 {
	x: number;
	y: number;
}

interface Point3 extends Point2 {
	z: number;
}

export interface LouverShadowGeometry {
	positions: Float32Array;
	uvs: Float32Array;
}

function javaRound(value: number) {
	return Math.floor(value + 0.5);
}

/** Source: `PageScrollAnimationLouver.B()` selects one of 60 two-degree meshes. */
export function louverShadowSampleIndex(angle: number) {
	let wrapped = angle % PRISM_FACE_ANGLE;
	if (wrapped < 0) wrapped += PRISM_FACE_ANGLE;
	const index = javaRound((wrapped * ORIGINAL_SAMPLE_COUNT) / PRISM_FACE_ANGLE);
	return index >= ORIGINAL_SAMPLE_COUNT ? 0 : index;
}

function projectToPagePlane(
	point: Readonly<Point3>,
	pageCenter: Readonly<Point2>,
	camera: Readonly<PerspectiveCamera>,
): Point2 {
	const scale = camera.z / (camera.z - point.z);
	const worldX = pageCenter.x + point.x;
	return {
		x: camera.center.x + (worldX - camera.center.x) * scale,
		y: camera.center.y + (point.y - camera.center.y) * scale,
	};
}

function orderedEdge(
	points: readonly [Point2, Point2, Point2],
	edge: "top" | "bottom",
): [Point2, Point2, Point2] {
	const ordered = [...points].sort((a, b) => a.x - b.x) as [Point2, Point2, Point2];
	const [first, middle, last] = ordered;
	const span = last.x - first.x;
	if (Math.abs(span) > Number.EPSILON) {
		const lineY = first.y + (last.y - first.y) * ((middle.x - first.x) / span);
		middle.y = edge === "top" ? Math.min(middle.y, lineY) : Math.max(middle.y, lineY);
	}
	return ordered;
}

/**
 * Exact phone-horizontal geometry port of `PageScrollShadowLouver.k.b(...)`
 * plus its six-vertex mesh builder. The original pre-projects each triangular
 * prism sample onto the page plane, then stores the shadow mesh at `-cellWidth`
 * for depth testing; Web emits those final screen-plane coordinates directly
 * and preserves the same painter order separately.
 */
export function louverShadowGeometry(
	angle: number,
	columnCenterX: number,
	cellWidth: number,
	pageHeight: number,
	pageCenter: Readonly<Point2>,
	camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
): LouverShadowGeometry {
	const sampledAngle = (louverShadowSampleIndex(angle) * PRISM_FACE_ANGLE) / ORIGINAL_SAMPLE_COUNT;
	const radius = (cellWidth * 0.5) / Math.cos(Math.PI / 6);
	const depthOffset = (cellWidth * Math.tan(Math.PI / 6)) / 2;
	const vertex = (phase: number, y: number): Point2 => {
		const point: Point3 = {
			x: Math.cos(phase - sampledAngle) * radius + columnCenterX,
			y,
			z: Math.sin(phase - sampledAngle) * radius - depthOffset,
		};
		return projectToPagePlane(point, pageCenter, camera);
	};
	const topY = pageCenter.y - pageHeight / 2;
	const bottomY = pageCenter.y + pageHeight / 2;
	const top = orderedEdge(
		[vertex((Math.PI * 3) / 2, topY), vertex((Math.PI * 5) / 6, topY), vertex(Math.PI / 6, topY)],
		"top",
	);
	const bottom = orderedEdge(
		[
			vertex((Math.PI * 3) / 2, bottomY),
			vertex((Math.PI * 5) / 6, bottomY),
			vertex(Math.PI / 6, bottomY),
		],
		"bottom",
	);
	const expansion = cellWidth * SHADOW_EXPANSION_RATIO;
	const span = Math.max(Number.EPSILON, top[2].x - top[0].x + expansion * 2);
	const middleU = Math.min(1, Math.max(0, (top[1].x - top[0].x + expansion) / span));

	return {
		positions: new Float32Array([
			top[0].x - expansion,
			top[0].y - expansion,
			top[1].x,
			top[1].y - expansion,
			top[2].x + expansion,
			top[2].y - expansion,
			bottom[0].x - expansion,
			bottom[0].y + expansion,
			bottom[1].x,
			bottom[1].y + expansion,
			bottom[2].x + expansion,
			bottom[2].y + expansion,
		]),
		uvs: new Float32Array([0, 0, middleU, 0, 1, 0, 0, 1, middleU, 1, 1, 1]),
	};
}

interface ColumnSurface {
	column: number;
	centerX: number;
	cellWidth: number;
	geometry: MeshGeometry;
	mesh: Mesh;
}

export class PageLouverShadowRenderer {
	private readonly columns: ColumnSurface[];
	private readonly pageCenter: Point2;
	private readonly pageHeight: number;

	constructor(
		texture: Texture,
		layer: Container,
		surface: Readonly<{ x: number; y: number; width: number; height: number }>,
		slots: readonly PageMotionSlot[],
	) {
		this.pageCenter = { x: surface.x + surface.width / 2, y: surface.y + surface.height / 2 };
		this.pageHeight = surface.height;
		const columns = [...new Set(slots.map(({ column }) => column))].sort((a, b) => a - b);
		if (
			(columns.length !== 3 && columns.length !== 4) ||
			columns.some((column, index) => column !== index)
		) {
			throw new RangeError("Louver shadow requires one complete 3- or 4-column grid");
		}
		const created: ColumnSurface[] = [];
		try {
			for (const column of columns) {
				const columnSlots = slots.filter((slot) => slot.column === column);
				const first = columnSlots[0];
				if (
					!first ||
					columnSlots.some(
						(slot) => slot.center.x !== first.center.x || slot.size.width !== first.size.width,
					)
				) {
					throw new RangeError(`Invalid louver shadow column ${column}`);
				}
				let geometry: MeshGeometry | undefined;
				let mesh: Mesh | undefined;
				try {
					geometry = new MeshGeometry({
						positions: new Float32Array(12),
						uvs: new Float32Array(12),
						indices: INDICES,
					});
					mesh = new Mesh({ geometry, texture });
					mesh.visible = false;
					layer.addChild(mesh);
				} catch (error) {
					mesh?.destroy();
					geometry?.destroy(true);
					throw error;
				}
				created.push({
					column,
					centerX: first.center.x - this.pageCenter.x,
					cellWidth: first.size.width,
					geometry,
					mesh,
				});
			}
		} catch (error) {
			for (const { geometry, mesh } of created) {
				mesh.destroy();
				geometry.destroy(true);
			}
			throw error;
		}
		this.columns = created;
	}

	preflight(shadow: Readonly<LouverShadowFrame>) {
		const angles = new Map(shadow.columnAngles.map(({ column, angle }) => [column, angle]));
		if (shadow.columnAngles.length !== this.columns.length || angles.size !== this.columns.length) {
			throw new RangeError("Louver shadow must describe every physical column");
		}
		for (const column of this.columns) {
			const angle = angles.get(column.column);
			if (angle === undefined || !Number.isFinite(angle)) {
				throw new RangeError(`Missing louver shadow column ${column.column}`);
			}
		}
	}

	present(
		shadow: Readonly<LouverShadowFrame>,
		camera: Readonly<PerspectiveCamera> = LAUNCHER_CAMERA,
	) {
		this.preflight(shadow);
		const angles = new Map(shadow.columnAngles.map(({ column, angle }) => [column, angle]));
		for (const column of this.columns) {
			const angle = angles.get(column.column)!;
			const sampled = louverShadowGeometry(
				angle,
				column.centerX,
				column.cellWidth,
				this.pageHeight,
				this.pageCenter,
				camera,
			);
			column.geometry.positions = sampled.positions;
			column.geometry.uvs = sampled.uvs;
			// Source: `PageScrollShadowLouver.k.b()` fixes the shadow plane at
			// world Z `-cellWidth`, behind all three prism faces.
			column.mesh.zIndex = -column.cellWidth * 1000 - 0.5;
			column.mesh.alpha = 1;
			column.mesh.visible = true;
		}
	}

	hide() {
		for (const { mesh } of this.columns) mesh.visible = false;
	}

	destroy() {
		for (const { geometry, mesh } of this.columns) {
			mesh.destroy();
			geometry.destroy(true);
		}
		this.columns.length = 0;
	}
}
