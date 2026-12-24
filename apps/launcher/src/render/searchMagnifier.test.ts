import { describe, expect, it } from "vitest";
import { createDesktopLayout } from "../layout/design";
import {
	originalSearchMagnifierMaskUrl,
	searchMagnifierSceneFrame,
	searchMagnifierVisibleAtY,
} from "./searchMagnifier";

describe("8.5.3 Search magnifier", () => {
	it("keeps the original 1.2× scene sample and mode-local quad dimensions", () => {
		const viewport = { width: 1080, height: 2340 };
		const frame = searchMagnifierSceneFrame({ x: 540, y: 2000 }, 150, viewport);
		expect(frame).toEqual({
			x: 477.5 / 1080,
			y: 1937.5 / 2340,
			width: 125 / 1080,
			height: 125 / 2340,
		});
	});

	it("uses the resolved Dock top and original mode margin for the lens threshold", () => {
		for (const mode of [9, 12, 16, 20] as const) {
			const layout = createDesktopLayout(mode);
			const boundary = layout.dockTop - layout.mode.searchMagnifier.bottomVisibilityMargin;
			expect(searchMagnifierVisibleAtY(boundary - 1, layout)).toBe(false);
			expect(searchMagnifierVisibleAtY(boundary, layout)).toBe(true);
			// The lens is below the page brick in the render tree. It must be ready
			// when a Cell crosses into Dock and its brick starts shrinking, even
			// though the lens itself sits above the Cell centre in screen space.
			expect(
				searchMagnifierVisibleAtY(layout.dockTop - layout.mode.searchMagnifier.yOffset, layout),
			).toBe(true);
		}
	});

	it("loads genuine 8.5.3 masks only for 12/20; 9/16 use explicit Web circles", () => {
		expect(originalSearchMagnifierMaskUrl(9)).toBeUndefined();
		expect(originalSearchMagnifierMaskUrl(12)).toContain("magnify_mask_12");
		expect(originalSearchMagnifierMaskUrl(16)).toBeUndefined();
		expect(originalSearchMagnifierMaskUrl(20)).toContain("magnify_mask_20");
	});
});
