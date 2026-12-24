import { Container, Sprite, Texture } from "pixi.js";
import { describe, expect, it, vi } from "vitest";
import { PAGE_SURFACE_BOUNDS } from "../layout/design";
import {
	colorMultiplierTint,
	multiplyTints,
	PageMotionAuxiliaryRenderer,
	pageEdgeShadowBounds,
} from "./pageMotionAuxiliaryRenderer";

describe("page motion auxiliary rendering", () => {
	it("maps the recovered material multiplier directly to a Pixi tint", () => {
		expect(colorMultiplierTint(0)).toBe(0x000000);
		expect(colorMultiplierTint(1)).toBe(0xffffff);
		expect(colorMultiplierTint(0.2)).toBe(0x333333);
		expect(colorMultiplierTint(0.6)).toBe(0x999999);
	});

	it("preserves the wallpaper's adaptive base tone while paging", () => {
		expect(multiplyTints(0x80c040, 0x804020)).toBe(0x403008);
		expect(multiplyTints(0x345678, 0xffffff)).toBe(0x345678);
	});

	it("places original edge-shadow textures on their recovered page boundaries", () => {
		expect(pageEdgeShadowBounds(PAGE_SURFACE_BOUNDS)).toEqual({
			top: { x: 0, y: PAGE_SURFACE_BOUNDS.y, width: 1080, height: 155 },
			bottom: {
				x: 0,
				y: PAGE_SURFACE_BOUNDS.y + PAGE_SURFACE_BOUNDS.height - 32,
				width: 1080,
				height: 32,
			},
		});
	});

	it("places a color overlay at its declared position between page stacks", () => {
		const textureFrom = vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);
		const background = new Sprite(Texture.WHITE);
		const backgroundLayer = new Container();
		const surfaceLayer = new Container();
		const renderer = new PageMotionAuxiliaryRenderer({
			background,
			backgroundLayer,
			surfaceLayer,
			surface: PAGE_SURFACE_BOUNDS,
			textureUrls: { topEdge: "top", bottomEdge: "bottom" },
		});

		try {
			renderer.apply([{ kind: "color-overlay", color: 0x000000, alpha: 0.5, renderOrder: -1 }]);
			expect(surfaceLayer.children).toHaveLength(1);
			expect(surfaceLayer.children[0]!.zIndex).toBe(-1);
			expect(surfaceLayer.children[0]!.visible).toBe(true);
		} finally {
			renderer.destroy();
			textureFrom.mockRestore();
		}
	});
});
