import { Container } from "pixi.js";
import { describe, expect, it } from "vitest";
import {
	LAUNCHER_CAMERA,
	applySpatialNode,
	applyViewportPlaneDepth,
	createSpatialNode,
	depthForPerspectiveScale,
	perspectiveScaleAtZ,
	placeNodeAtScreenPoint,
	projectiveClipDepthAtZ,
	projectivePainterOrderAtZ,
	projectPlane,
	projectPlaneRegion,
	projectPoint,
	projectedQuadBounds,
} from "./spatial";

describe("launcher perspective space", () => {
	it("uses the original 3800 camera distance and projects positive z toward the viewer", () => {
		expect(LAUNCHER_CAMERA.z).toBe(3800);
		expect(perspectiveScaleAtZ(60)).toBeCloseTo(3800 / 3740);
		expect(perspectiveScaleAtZ(-60)).toBeLessThan(1);
	});

	it("maps every projective effect surface through one monotonic painter depth", () => {
		expect(projectivePainterOrderAtZ(-360)).toBeLessThan(projectivePainterOrderAtZ(-30));
		expect(projectivePainterOrderAtZ(-15, 1)).toBeGreaterThan(projectivePainterOrderAtZ(-15));
	});

	it("maps the recovered camera near and far planes to OpenGL clip depth", () => {
		expect(projectiveClipDepthAtZ(LAUNCHER_CAMERA.z - LAUNCHER_CAMERA.nearDistance)).toBeCloseTo(
			-1,
		);
		expect(projectiveClipDepthAtZ(LAUNCHER_CAMERA.z - LAUNCHER_CAMERA.farDistance)).toBeCloseTo(1);
		expect(projectiveClipDepthAtZ(300)).toBeLessThan(projectiveClipDepthAtZ(0));
		expect(projectiveClipDepthAtZ(0)).toBeLessThan(projectiveClipDepthAtZ(-300));
	});

	it("preserves the pointer position while lifting a dragged node by Z + 60", () => {
		const node = createSpatialNode({ x: 0, y: 0, z: 0 });
		placeNodeAtScreenPoint(node, { x: 220, y: 900 }, 60);
		expect(projectPoint(node.position)).toMatchObject({ x: 220, y: 900 });
		expect(node.position.z).toBe(60);
	});

	it("round-trips legacy depth scales without retaining scale as depth state", () => {
		const z = depthForPerspectiveScale(0.99);
		expect(z).toBeLessThan(0);
		expect(perspectiveScaleAtZ(z)).toBeCloseTo(0.99);
	});

	it("projects full-screen scene planes around the camera axis", () => {
		const plane = new Container();
		const z = depthForPerspectiveScale(0.86);
		applyViewportPlaneDepth(plane, z);

		expect({ x: plane.pivot.x, y: plane.pivot.y }).toEqual(LAUNCHER_CAMERA.center);
		expect({ x: plane.x, y: plane.y }).toEqual(LAUNCHER_CAMERA.center);
		expect(plane.scale.x).toBeCloseTo(0.86);
	});

	it("does not confuse camera clip distances with folder transition depth", () => {
		const closedBookcaseScale = 246 / (1080 * 2);
		const z = depthForPerspectiveScale(closedBookcaseScale);

		expect(z).toBeLessThan(-LAUNCHER_CAMERA.farDistance);
		expect(perspectiveScaleAtZ(z)).toBeCloseTo(closedBookcaseScale);
	});

	it("projects a rotated page into a non-affine quadrilateral", () => {
		const page = createSpatialNode({ x: 540, y: 1170, z: 0 });
		page.rotation.y = Math.PI / 5;
		const quad = projectPlane(page, { width: 1080, height: 2340 });
		expect(quad.topLeft.scale).not.toBeCloseTo(quad.topRight.scale);
		expect(quad.bottomLeft.x).toBeLessThan(quad.bottomRight.x);
	});

	it("projects a Cell region through its owning page pose", () => {
		const page = createSpatialNode({ x: 540, y: 1170, z: -180 });
		page.rotation.y = Math.PI / 6;
		const region = projectPlaneRegion(page, { x: -360, y: -400 }, { width: 360, height: 420 });
		const bounds = projectedQuadBounds(region);

		expect(bounds.x + bounds.width / 2).toBeLessThan(540);
		expect(bounds.width).toBeGreaterThan(0);
		expect(bounds.height).toBeGreaterThan(0);
	});

	it("rejects X/Y rotation at the affine Container projection boundary", () => {
		const page = createSpatialNode({ x: 540, y: 1170, z: 0 });
		page.rotation.y = Math.PI / 5;
		expect(() => applySpatialNode(new Container(), page)).toThrow(
			"X/Y rotation requires a projective page renderer",
		);
	});
});
