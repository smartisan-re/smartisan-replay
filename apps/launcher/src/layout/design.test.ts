import { describe, expect, it } from "vitest";
import {
	CELL_HEIGHT,
	DEFAULT_LAUNCHER_DEVICE_PROFILE,
	DEFAULT_DESKTOP_LAYOUT,
	DESKTOP_DOT_Y,
	DESIGN_HEIGHT,
	DESIGN_WIDTH,
	DOCK_BOTTOM,
	DOCK_HEIGHT,
	DOCK_TOP,
	GRID_TOP,
	FOLDER_BOOKCASE_TOP,
	FOLDER_CELL_CONTENT_METRICS,
	FOLDER_CHILD_LABEL_FONT_SIZE,
	FOLDER_CHILD_LABEL_Y,
	FOLDER_DOT_Y,
	FOLDER_PAGE_CLIP,
	FOLDER_PAGE_STRIDE,
	FOLDER_TITLE_FONT_SIZE,
	FOLDER_TITLE_Y,
	cellCenter,
	cellIconOffsetY,
	cellLiftShadowSize,
	dockCellCenter,
	fitDesignViewport,
	folderCellCenter,
	folderOpenContentBounds,
	folderOpenInputBounds,
	folderPreviewCenterOffsetY,
	folderPreviewGeometry,
	folderPreviewGridSize,
	folderPreviewIconCenter,
	folderPreviewSize,
	launcherTextureResolutionForDensityMode,
	pageDotCenterX,
	pageCellCenterInViewport,
	trashCenterX,
	deriveDesktopVerticalLayout,
	createDesktopLayout,
} from "./design";

describe("design viewport", () => {
	it("resolves the current ROM density profile into one scene geometry", () => {
		expect(DEFAULT_LAUNCHER_DEVICE_PROFILE).toMatchObject({
			id: "phone-1080x2340-density-2",
			densityMode: 2,
			viewport: { width: 1080, height: 2340 },
			pageDots: { size: 21, spacing: 9, maskRadius: 7 },
		});
		expect(
			launcherTextureResolutionForDensityMode(DEFAULT_LAUNCHER_DEVICE_PROFILE.densityMode),
		).toBe("1080p");
		expect(DEFAULT_DESKTOP_LAYOUT.deviceProfile).toBe(DEFAULT_LAUNCHER_DEVICE_PROFILE);
		expect(DEFAULT_DESKTOP_LAYOUT.mode.id).toBe(20);
		expect(DEFAULT_DESKTOP_LAYOUT.pageDots).toBe(DEFAULT_LAUNCHER_DEVICE_PROFILE.pageDots);
		expect(DEFAULT_DESKTOP_LAYOUT.camera).toEqual({
			center: { x: 540, y: 1170 },
			z: 3800,
			nearDistance: 2000,
			farDistance: 6000,
		});
		expect(DEFAULT_DESKTOP_LAYOUT.folder.pageClip).toEqual(FOLDER_PAGE_CLIP);
	});

	it("letterboxes the 1080 × 2340 design without distortion", () => {
		const transform = fitDesignViewport(1280, 720);

		expect(transform.scale).toBeCloseTo(720 / DESIGN_HEIGHT);
		expect(transform.x).toBeCloseTo((1280 - DESIGN_WIDTH * transform.scale) / 2);
		expect(transform.y).toBe(0);
	});

	it("lays out the default twenty-cell grid in five distinct rows", () => {
		const first = cellCenter(DEFAULT_DESKTOP_LAYOUT, 0);
		const center = cellCenter(DEFAULT_DESKTOP_LAYOUT, 5);
		const last = cellCenter(DEFAULT_DESKTOP_LAYOUT, 19);

		expect(first.x).toBeLessThan(center.x);
		expect(center.x).toBeLessThan(last.x);
		expect(first.y).toBeLessThan(center.y);
		expect(center.y).toBeLessThan(last.y);
	});

	it("uses the original 90px navigation-surface profile for the active layout", () => {
		expect(CELL_HEIGHT).toBe(356);
		expect(GRID_TOP).toBe(120);
		expect(DOCK_TOP).toBe(1900);
		expect(DOCK_HEIGHT).toBe(350);
		expect(DOCK_BOTTOM).toBe(DESIGN_HEIGHT - 90);
		expect(cellCenter(DEFAULT_DESKTOP_LAYOUT, 0).y).toBe(GRID_TOP + CELL_HEIGHT / 2);
		expect(cellCenter(DEFAULT_DESKTOP_LAYOUT, 19).y + CELL_HEIGHT / 2).toBe(DOCK_TOP);
	});

	it("reserves the original 90px navigation bar when that system mode is enabled", () => {
		expect(
			deriveDesktopVerticalLayout(
				{
					statusBarHeight: 120,
					navigationBarHeight: 90,
					navigationBarVisible: true,
				},
				DESIGN_HEIGHT,
				3,
				522,
			),
		).toMatchObject({
			contentBottom: 2250,
			cellHeight: 536,
			gridTop: 120,
			gridHeight: 1608,
			dockTop: 1728,
			dockHeight: 522,
			dockBottom: 2250,
		});
	});

	it("keeps the original gesture-navigation branch available without a bottom inset", () => {
		expect(
			deriveDesktopVerticalLayout(
				{
					statusBarHeight: 120,
					navigationBarHeight: 90,
					navigationBarVisible: false,
				},
				DESIGN_HEIGHT,
				3,
				522,
			),
		).toMatchObject({
			contentBottom: 2340,
			cellHeight: 566,
			gridTop: 120,
			gridHeight: 1698,
			dockTop: 1818,
			dockHeight: 522,
			dockBottom: 2340,
		});
	});

	it("uses the original centered bookcase and folder-only 3 × 3 page margins", () => {
		expect(FOLDER_BOOKCASE_TOP).toBe(492);
		expect(FOLDER_TITLE_Y).toBe(253);
		expect(FOLDER_TITLE_FONT_SIZE).toBe(58);
		expect(FOLDER_CHILD_LABEL_Y).toBe(108);
		expect(FOLDER_CHILD_LABEL_FONT_SIZE).toBe(27);
		expect(FOLDER_CELL_CONTENT_METRICS).toMatchObject({
			iconSizeWithShadow: 216,
			labelCenterOffsetY: 108,
			labelFontSize: 27,
		});
		expect(FOLDER_CELL_CONTENT_METRICS.iconSize).toBeCloseTo((192 * 216) / 246);
		expect(FOLDER_PAGE_CLIP).toEqual({ x: 110, y: 642, width: 860, height: 1056 });
		expect(FOLDER_PAGE_STRIDE).toBe(860);
		expect(FOLDER_DOT_Y).toBe(1757);
		expect(folderCellCenter(0)).toEqual({ x: 253.33333333333334, y: 818 });
		expect(folderCellCenter(4)).toEqual({ x: 540, y: 1170 });
		expect(folderCellCenter(8)).toEqual({ x: 826.6666666666667, y: 1522 });
		expect(folderPreviewGridSize(4)).toBe(2);
		expect(folderPreviewGridSize(5)).toBe(3);
		expect(folderPreviewGeometry(DEFAULT_DESKTOP_LAYOUT, 4)).toEqual({
			iconSideLength: 50,
			horizontalGap: -2,
			verticalGap: 15,
			leftMargin: 40,
			topMargin: 23,
		});
		expect(folderPreviewCenterOffsetY(DEFAULT_DESKTOP_LAYOUT, 4)).toBe(8.5);
		expect(folderPreviewIconCenter(DEFAULT_DESKTOP_LAYOUT, 4, 0)).toEqual({ x: -24, y: -41 });
		expect(folderPreviewIconCenter(DEFAULT_DESKTOP_LAYOUT, 4, 3)).toEqual({ x: 24, y: 24 });
		expect(folderPreviewCenterOffsetY(DEFAULT_DESKTOP_LAYOUT, 5)).toBe(9);
		expect(folderPreviewIconCenter(DEFAULT_DESKTOP_LAYOUT, 5, 0)).toEqual({ x: -32, y: -52 });
		expect(folderPreviewIconCenter(DEFAULT_DESKTOP_LAYOUT, 5, 4)).toEqual({ x: 0, y: -9 });
		expect(folderPreviewIconCenter(DEFAULT_DESKTOP_LAYOUT, 5, 8)).toEqual({ x: 32, y: 34 });
	});

	it("keeps the child scissor and top-expanded input guard as separate geometry", () => {
		const sharedSurface = { openInputTopInset: 125 / 1356 };
		expect(folderOpenContentBounds(sharedSurface)).toBe(FOLDER_PAGE_CLIP);
		expect(folderOpenInputBounds(sharedSurface)).toEqual({
			x: 110,
			y: 617,
			width: 860,
			height: 1081,
		});

		const glimeSurface = {
			openTextureScale: 0.89,
			openContentClipInsets: {
				top: (614 - 3 * 184) / 614,
				right: 27 / 1536,
				bottom: 0,
				left: 27 / 1536,
			},
			openInputTopInset: 27 / 1962,
		};
		const adapted = folderOpenContentBounds(glimeSurface);

		expect(adapted.x).toBeCloseTo(76.2961);
		expect(adapted.y).toBeCloseTo(688.4433);
		expect(adapted.width).toBeCloseTo(927.4078);
		expect(adapted.height).toBeCloseTo(1084.9767);
		expect(adapted.x + adapted.width).toBeCloseTo(1003.7039);
		expect(adapted.y + adapted.height).toBeCloseTo(1773.42);

		const input = folderOpenInputBounds(glimeSurface);
		expect(input.x).toBeCloseTo(adapted.x);
		expect(input.y).toBeCloseTo(583.1879);
		expect(input.width).toBeCloseTo(adapted.width);
		expect(input.height).toBeCloseTo(1190.2321);
		expect(input.y + input.height).toBeCloseTo(adapted.y + adapted.height);
	});

	it("centers the shared original page dots below a multi-page folder", () => {
		expect(pageDotCenterX(2, 0)).toBe(525);
		expect(pageDotCenterX(2, 1)).toBe(555);
		expect(DESKTOP_DOT_Y).toBeCloseTo(1935);
	});

	it("keeps off-screen page targets outside the current viewport", () => {
		expect(pageCellCenterInViewport(DEFAULT_DESKTOP_LAYOUT, 1, 0, -DESIGN_WIDTH)).toEqual(
			cellCenter(DEFAULT_DESKTOP_LAYOUT, 0),
		);
		expect(pageCellCenterInViewport(DEFAULT_DESKTOP_LAYOUT, 0, 0, -DESIGN_WIDTH).x).toBe(
			cellCenter(DEFAULT_DESKTOP_LAYOUT, 0).x - DESIGN_WIDTH,
		);
	});

	it("reserves the left quarter of the dock for the trash during a drag", () => {
		expect(
			[0, 1, 2].map((index) => dockCellCenter(DEFAULT_DESKTOP_LAYOUT, index, 3, "left").x),
		).toEqual([405, 675, 945]);
		expect(
			[0, 1, 2].map((index) => dockCellCenter(DEFAULT_DESKTOP_LAYOUT, index, 3, "right").x),
		).toEqual([135, 405, 675]);
		expect(trashCenterX(3, "left")).toBe(135);
		expect(trashCenterX(3, "right")).toBe(945);
	});

	it("centers the current number of dock items across the full resting area", () => {
		expect([0, 1, 2].map((index) => dockCellCenter(DEFAULT_DESKTOP_LAYOUT, index, 3).x)).toEqual([
			180, 540, 900,
		]);
		expect([0, 1].map((index) => dockCellCenter(DEFAULT_DESKTOP_LAYOUT, index, 2).x)).toEqual([
			270, 810,
		]);
		expect(dockCellCenter(DEFAULT_DESKTOP_LAYOUT, 0, 1).x).toBe(540);
	});

	it("uses the original centered-trash geometry for a lone dock item", () => {
		expect(dockCellCenter(DEFAULT_DESKTOP_LAYOUT, 0, 1, "center").x).toBe(540);
		expect(trashCenterX(1, "center")).toBe(540);
	});

	it("derives all four original mode families from one immutable profile", () => {
		expect(
			[9, 12, 16, 20].map((mode) => createDesktopLayout(mode as 9 | 12 | 16 | 20).mode),
		).toMatchObject([
			{ columns: 3, rows: 3, dockCapacity: 3, labelFontSize: 36 },
			{ columns: 3, rows: 4, dockCapacity: 3, labelFontSize: 36 },
			{ columns: 4, rows: 4, dockCapacity: 4, labelFontSize: 30 },
			{ columns: 4, rows: 5, dockCapacity: 4, labelFontSize: 30 },
		]);
		const mode20 = createDesktopLayout(20);
		expect(folderPreviewSize(mode20)).toBe(178);
		expect(folderPreviewCenterOffsetY(mode20, 4)).toBe(8.5);
		expect(folderPreviewIconCenter(mode20, 4, 0)).toEqual({ x: -24, y: -41 });
		expect(folderPreviewIconCenter(mode20, 4, 3)).toEqual({ x: 24, y: 24 });
		expect(folderPreviewCenterOffsetY(mode20, 5)).toBe(9);
		expect(folderPreviewIconCenter(mode20, 5, 0)).toEqual({ x: -32, y: -52 });
		expect(folderPreviewIconCenter(mode20, 5, 8)).toEqual({ x: 32, y: 34 });
	});

	it("switches only the original Cell content offset when app names are hidden", () => {
		const modes = [9, 12, 16, 20] as const;
		expect(
			modes.map((mode) => {
				const metrics = createDesktopLayout(mode).mode;
				return [cellIconOffsetY(metrics, true), cellIconOffsetY(metrics, false)];
			}),
		).toEqual([
			[8, 0],
			[8, 0],
			[8, 0],
			[8, 0],
		]);
		expect(cellIconOffsetY(FOLDER_CELL_CONTENT_METRICS, true)).toBe(8);
		expect(cellIconOffsetY(FOLDER_CELL_CONTENT_METRICS, false)).toBe(0);
	});

	it("uses the original mode-specific folder transition modulus", () => {
		const modes = [9, 12, 16, 20] as const;
		expect(modes.map((mode) => createDesktopLayout(mode).mode.folderAnimation)).toEqual([
			{ previewOpenScale: 5.4, previewTargetOffsetY: 70 },
			{ previewOpenScale: 5.4, previewTargetOffsetY: 70 },
			{ previewOpenScale: 7.5, previewTargetOffsetY: 70 },
			{ previewOpenScale: 7.5, previewTargetOffsetY: 70 },
		]);
		expect(
			folderPreviewSize(createDesktopLayout(12)) *
				createDesktopLayout(12).mode.folderAnimation.previewOpenScale,
		).toBeCloseTo(1328.4);
		expect(
			folderPreviewSize(createDesktopLayout(20)) *
				createDesktopLayout(20).mode.folderAnimation.previewOpenScale,
		).toBeCloseTo(1335);
	});

	it("keeps the original mode-specific long-press Gaussian targets", () => {
		const modes = [9, 12, 16, 20] as const;
		expect(modes.map((mode) => createDesktopLayout(mode).mode.longPressGaussian)).toEqual([
			{ radius: 20, targetWidth: 102, passPairs: 3 },
			{ radius: 20, targetWidth: 102, passPairs: 3 },
			{ radius: 20, targetWidth: 77, passPairs: 3 },
			{ radius: 20, targetWidth: 77, passPairs: 3 },
		]);
	});

	it("applies the original standard and transparent lifted-shadow ratios per mode", () => {
		const expected = {
			9: { width: 468 / 360, standardHeight: 676 / 520, transparentHeight: 624 / 480 },
			12: { width: 468 / 360, standardHeight: 564 / 420, transparentHeight: 544 / 400 },
			16: { width: 374 / 270, standardHeight: 578 / 416, transparentHeight: 624 / 458 },
			20: { width: 374 / 270, standardHeight: 478 / 346, transparentHeight: 624 / 458 },
		} as const;

		for (const mode of [9, 12, 16, 20] as const) {
			const layout = createDesktopLayout(mode);
			const standard = cellLiftShadowSize(layout, {
				source: "launcher-layout",
				family: "standard",
			});
			const transparent = cellLiftShadowSize(layout, {
				source: "launcher-layout",
				family: "transparent",
			});
			expect(standard.width / layout.cellWidth).toBeCloseTo(expected[mode].width);
			expect(transparent.width / layout.cellWidth).toBeCloseTo(expected[mode].width);
			expect(standard.height / layout.cellHeight).toBeCloseTo(expected[mode].standardHeight);
			expect(transparent.height / layout.cellHeight).toBeCloseTo(expected[mode].transparentHeight);
		}
	});

	it("preserves a theme-authored shadow frame around the rendered Cell", () => {
		const layout = createDesktopLayout(12);
		const size = cellLiftShadowSize(layout, {
			source: "theme-assets",
			imageWidth: 348,
			imageHeight: 450,
			contentWidth: 312,
			contentHeight: 414,
		});

		expect(size.width / layout.cellWidth).toBeCloseTo(348 / 312);
		expect(size.height / layout.cellHeight).toBeCloseTo(450 / 414);
	});
});
