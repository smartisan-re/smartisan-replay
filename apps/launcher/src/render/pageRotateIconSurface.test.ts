import { describe, expect, it } from "vitest";
import type { PageMotionSlotBodyFrame } from "../animation/pageMotion";
import { cellCenter, createDesktopLayout } from "../layout/design";
import {
	rotateIconBackdropSampleFrame,
	rotateIconBodyGeometry,
	rotateIconShadowGeometry,
	rotateIconShadowRenderOrder,
} from "./pageRotateIconSurface";
import { createSpatialNode, LAUNCHER_CAMERA, projectivePainterOrderAtZ } from "./spatial";

function bodyFrame(sampleIndex = 45): PageMotionSlotBodyFrame {
	const layout = createDesktopLayout(9);
	const center = cellCenter(layout, 4);
	const pose = createSpatialNode({ ...center, z: -15 });
	pose.rotation.y = -Math.PI / 2;
	return {
		kind: "rotate-icon-cuboid",
		slotIndex: 4,
		pose,
		size: { width: layout.cellWidth, height: layout.cellHeight, depth: 30 },
		visible: true,
		alpha: 1,
		renderOrder: projectivePainterOrderAtZ(-15),
		shadow: { sampleIndex, alpha: 0.5 },
	};
}

describe("rotate-icon supplementary surfaces", () => {
	it("maps the original 30px Gaussian side sample through a cropped/downsampled backdrop", () => {
		const layout = createDesktopLayout(12);
		const slot = {
			center: cellCenter(layout, 4),
			size: { width: layout.cellWidth, height: layout.cellHeight },
		};
		const frame = rotateIconBackdropSampleFrame({ x: 20, y: 30, width: 270, height: 585 }, slot);

		expect(frame.x).toBeCloseTo(20 + ((slot.center.x - 15) / 1080) * 270);
		expect(frame.y).toBeCloseTo(30 + ((slot.center.y - slot.size.height / 2) / 2340) * 585);
		expect(frame.width).toBeCloseTo(7.5);
		expect(frame.height).toBeCloseTo((slot.size.height / 2340) * 585);
	});

	it("projects the four-sided body with the original simple directional light", () => {
		const geometry = rotateIconBodyGeometry(bodyFrame(), LAUNCHER_CAMERA);

		expect(geometry.positions).toHaveLength(32);
		expect(geometry.brightness).toHaveLength(16);
		expect(geometry.clipDepth).toHaveLength(16);
		expect([...geometry.positions].every(Number.isFinite)).toBe(true);
		expect([...geometry.clipDepth].every(Number.isFinite)).toBe(true);
		expect(Math.max(...geometry.clipDepth)).toBeGreaterThan(Math.min(...geometry.clipDepth));
		// Source: SimpleTextureDirLightMaterial has a fixed 0.4 ambient floor and
		// no TextureBatch depth attenuation, so the Cell texture never blacks out.
		expect([...geometry.brightness].every((value) => value >= 0.4 && value <= 1)).toBe(true);
		expect([...geometry.brightness].some((value) => value < 0.5)).toBe(true);
		const nonDegenerateFaces = Array.from({ length: 4 }, (_, faceIndex) => {
			const offset = faceIndex * 8;
			return (
				geometry.positions[offset] !== geometry.positions[offset + 2] ||
				geometry.positions[offset + 1] !== geometry.positions[offset + 3]
			);
		}).filter(Boolean);
		expect(nonDegenerateFaces.length).toBeGreaterThan(0);
	});

	it("emits the original two-quad 90-sample silhouette without clamping its UV split", () => {
		const frame = bodyFrame(45);
		const geometry = rotateIconShadowGeometry(frame, LAUNCHER_CAMERA);

		expect(geometry.positions).toHaveLength(16);
		expect(geometry.uvs).toHaveLength(16);
		expect([...geometry.positions].every(Number.isFinite)).toBe(true);
		expect([...geometry.uvs].every(Number.isFinite)).toBe(true);
		expect(geometry.uvs[2]).toBeGreaterThan(0);
		expect(geometry.uvs[8]).toBeCloseTo(1 - geometry.uvs[2]!);
		// Source: PageScrollShadowRotateIcon stores this mesh at z=-cellWidth,
		// behind the Cell assembly around z=-30...0. All three surfaces must
		// consume the same Web painter-order mapping.
		expect(rotateIconShadowRenderOrder(frame.size.width)).toBeLessThan(frame.renderOrder);
	});
});
