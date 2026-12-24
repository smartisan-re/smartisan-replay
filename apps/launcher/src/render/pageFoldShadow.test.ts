import { describe, expect, it } from "vitest";
import { foldShadowGeometry, ROTATE_PAGE_SHADOW_EXPANSION_RATIO } from "./pageFoldShadow";
import type { ProjectedQuad } from "./spatial";

function quad(left: number, right: number): ProjectedQuad {
	return {
		topLeft: { x: left, y: 0, scale: 1 },
		topRight: { x: right, y: 0, scale: 1 },
		bottomRight: { x: right, y: 100, scale: 1 },
		bottomLeft: { x: left, y: 100, scale: 1 },
	};
}

describe("rotate-page fold shadow", () => {
	it("uses the original six vertices and expands all outer edges by 8% of page width", () => {
		expect(ROTATE_PAGE_SHADOW_EXPANSION_RATIO).toBe(0.08);
		const geometry = foldShadowGeometry(quad(0, 100), quad(100, 200), 100);

		expect([...geometry.positions]).toEqual([
			-8, -8, 100, -8, 208, -8, -8, 108, 100, 108, 208, 108,
		]);
		expect([...geometry.uvs]).toEqual([0, 0, 0.5, 0, 1, 0, 0, 1, 0.5, 1, 1, 1]);
	});

	it("normalizes reversed input order before building the shared fold", () => {
		expect(foldShadowGeometry(quad(100, 200), quad(0, 100), 100)).toEqual(
			foldShadowGeometry(quad(0, 100), quad(100, 200), 100),
		);
	});
});
