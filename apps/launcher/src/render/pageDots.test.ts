import { describe, expect, it } from "vitest";
import { PAGE_DOT_SIZE, PAGE_DOT_SPACING, pageDotCenterX } from "../layout/design";
import { blackLauncherTheme } from "../theme/smartisan_theme_black";
import { createPageDots, setPageDotsAlpha, syncPageDots } from "./pageDots";
import { depthForPerspectiveScale } from "./spatial";

describe("page dots", () => {
	it("applies visibility to the complete three-layer pager root", () => {
		const view = createPageDots(3, 1900, blackLauncherTheme.assets.pageDots);
		expect(view.root.visible).toBe(false);
		expect(view.root.alpha).toBe(0);

		setPageDotsAlpha(view, 0.5);
		expect(view.root.visible).toBe(true);
		expect(view.root.alpha).toBe(0.5);

		setPageDotsAlpha(view, 0);
		expect(view.root.visible).toBe(false);
	});

	it("keeps the moving dot centered in its stencil hole while sinking in Z", () => {
		const pageCount = 3;
		const y = 1900;
		const view = createPageDots(pageCount, y, blackLauncherTheme.assets.pageDots);
		const depthZ = depthForPerspectiveScale(0.9);
		const offset = -540;
		const expectedX = pageDotCenterX(pageCount, 0) + (PAGE_DOT_SIZE + PAGE_DOT_SPACING) / 2;

		syncPageDots(view, offset, 1080, depthZ);
		expect(view.movingDotSpatial.position.z).toBe(depthZ);
		expect(view.movingDotRoot.x).toBeCloseTo(expectedX);
		expect(view.movingDotRoot.y).toBeCloseTo(y);
		expect(view.movingDotRoot.scale.x).toBeCloseTo(0.9);

		// Repeated drag frames must not feed inverse-projected world Y back in as
		// the next screen-space anchor.
		syncPageDots(view, offset, 1080, depthZ);
		expect(view.movingDotRoot.y).toBeCloseTo(y);
	});
});
