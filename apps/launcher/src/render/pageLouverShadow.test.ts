import { Container, Texture } from "pixi.js";
import { describe, expect, it } from "vitest";
import { cellCenter, createDesktopLayout } from "../layout/design";
import {
	louverShadowGeometry,
	louverShadowSampleIndex,
	PageLouverShadowRenderer,
} from "./pageLouverShadow";
import { LAUNCHER_CAMERA } from "./spatial";

function expectFloatArray(actual: Float32Array, expected: readonly number[]) {
	expect(actual).toHaveLength(expected.length);
	for (let index = 0; index < expected.length; index++) {
		expect(actual[index]).toBeCloseTo(expected[index]!, 4);
	}
}

describe("page louver shadow", () => {
	it("selects the original 60 two-degree samples with Java rounding and wraparound", () => {
		expect(louverShadowSampleIndex(0)).toBe(0);
		expect(louverShadowSampleIndex(Math.PI / 3)).toBe(30);
		expect(louverShadowSampleIndex(-Math.PI / 3)).toBe(30);
		expect(louverShadowSampleIndex((Math.PI * 2) / 3)).toBe(0);
		expect(louverShadowSampleIndex((-Math.PI * 2) / 3)).toBe(0);
	});

	it("ports the expanded six-vertex vertical shadow hull in page-screen coordinates", () => {
		const layout = createDesktopLayout(12);
		const surface = layout.pageSurfaceBounds;
		const pageCenter = {
			x: surface.x + surface.width / 2,
			y: surface.y + surface.height / 2,
		};
		const first = louverShadowGeometry(
			0,
			cellCenter(layout, 0).x - pageCenter.x,
			layout.cellWidth,
			surface.height,
			pageCenter,
			{ ...LAUNCHER_CAMERA, center: pageCenter },
		);
		const sameSample = louverShadowGeometry(
			(Math.PI / 180) * 0.9,
			cellCenter(layout, 0).x - pageCenter.x,
			layout.cellWidth,
			surface.height,
			pageCenter,
			{ ...LAUNCHER_CAMERA, center: pageCenter },
		);
		const sixtyDegrees = louverShadowGeometry(
			Math.PI / 3,
			cellCenter(layout, 0).x - pageCenter.x,
			layout.cellWidth,
			surface.height,
			pageCenter,
			{ ...LAUNCHER_CAMERA, center: pageCenter },
		);
		const ys = [...first.positions].filter((_, index) => index % 2 === 1);

		expect(first.positions).toEqual(sameSample.positions);
		// Golden coordinates from `PageScrollShadowLouver.k.b()` for MODE_12's
		// first 360px column, 1712px page plane, and original launcher camera.
		expectFloatArray(
			first.positions,
			[
				-64.800003, 55.200001, 207.296494, 55.200001, 424.799988, 55.200001, -64.800003,
				1896.800049, 207.296494, 1896.800049, 424.799988, 1896.800049,
			],
		);
		expectFloatArray(first.uvs, [0, 0, 0.555753, 0, 1, 0, 0, 1, 0.555753, 1, 1, 1]);
		expectFloatArray(
			sixtyDegrees.positions,
			[
				-36.795708, 99.591988, 169.877838, 31.131742, 434.134766, 99.591988, -36.795708,
				1852.407959, 169.877838, 1920.868286, 434.134766, 1852.407959,
			],
		);
		expectFloatArray(sixtyDegrees.uvs, [0, 0, 0.438862, 0, 1, 0, 0, 1, 0.438862, 1, 1, 1]);
		expect([...first.positions].every(Number.isFinite)).toBe(true);
		expect(Math.min(...ys)).toBeLessThan(surface.y);
		expect(Math.max(...ys)).toBeGreaterThan(surface.y + surface.height);
	});

	it("owns one original shadow mesh per physical column and hides them as one resource", () => {
		const layout = createDesktopLayout(16);
		const slots = Array.from({ length: layout.mode.capacity }, (_, slotIndex) => ({
			slotIndex,
			row: Math.floor(slotIndex / layout.mode.columns),
			column: slotIndex % layout.mode.columns,
			center: cellCenter(layout, slotIndex),
			size: { width: layout.cellWidth, height: layout.cellHeight },
		}));
		const layer = new Container();
		const renderer = new PageLouverShadowRenderer(
			Texture.WHITE,
			layer,
			layout.pageSurfaceBounds,
			slots,
		);

		try {
			const frame = {
				kind: "louver-columns",
				columnAngles: [0, 1, 2, 3].map((column) => ({ column, angle: -Math.PI / 6 })),
			} as const;
			renderer.present(frame);
			expect(layer.children).toHaveLength(4);
			expect(layer.children.every(({ visible }) => visible)).toBe(true);
			expect(() =>
				renderer.preflight({
					...frame,
					columnAngles: [...frame.columnAngles, frame.columnAngles[3]!],
				}),
			).toThrow(/every physical column/);
			renderer.hide();
			expect(layer.children.every(({ visible }) => !visible)).toBe(true);
		} finally {
			renderer.destroy();
		}
	});
});
