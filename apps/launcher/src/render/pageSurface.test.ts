import { Container, Mesh, Sprite, Texture } from "pixi.js";
import { describe, expect, it, vi } from "vitest";
import type { LauncherApp } from "../domain/apps";
import {
	CELL_HEIGHT,
	CELL_WIDTH,
	DEFAULT_DESKTOP_LAYOUT,
	FOLDER_CELL_CONTENT_METRICS,
	createDesktopLayout,
} from "../layout/design";
import { aeroLauncherTheme } from "../theme/smartisan_theme_aero";
import { blackLauncherTheme } from "../theme/smartisan_theme_black";
import {
	beginCellBrickTextureTransition,
	attachCellView,
	commitCellPresentationOffset,
	createCellView as createThemedCellView,
	hasPageBrickSurfaces,
	sampleCellBrickTextureTransition,
	setCellLiftProgress,
	setCellPosition,
	setCellRenderOrder,
	styleCellViewForLocation,
	styleFolderChildView,
	syncCellSpatial,
} from "./cellView";
import {
	createPageBrick,
	createPageBrickTransition,
	createPageVacancyView,
	pageSurfaceOwner,
	planPageBrickTextureCommit,
	populateBoundaryEmptyPage,
	resolveDetachedBrickVisibility,
} from "./pageSurface";
import { perspectiveScaleAtZ } from "./spatial";
import type { ThemeBackdropRenderer } from "./themeBackdropRenderer";
import { createDirectThemeIconTextureResolver } from "./themeIconRenderer";
import { ThemeSurfaceRenderer } from "./themeSurface";

const app: LauncherApp = {
	id: "calendar",
	name: "日历",
	iconUrl: "calendar.png",
};
const theme = blackLauncherTheme;
const modeAssets = theme.modes[12];
const pageBricks = modeAssets.pageBricks;
const icons = createDirectThemeIconTextureResolver(theme.tokens.icon);
const createCellView = (item: LauncherApp, index: number) => {
	const view = createThemedCellView(item, index, theme, modeAssets, DEFAULT_DESKTOP_LAYOUT, {
		icons,
	});
	if (!hasPageBrickSurfaces(view)) {
		throw new Error("Expected a page-brick Cell in this test");
	}
	return view;
};

describe("page surface ownership", () => {
	it.each([9, 12, 16, 20] as const)(
		"displays the complete ordinary-shadow icon canvas in MODE_%i",
		(mode) => {
			const layout = createDesktopLayout(mode);
			const cell = createThemedCellView(app, 0, theme, theme.modes[mode], layout, { icons });
			const icon = cell.content.children[0];

			expect(icon).toBeInstanceOf(Sprite);
			expect(icon?.width).toBe(layout.mode.iconSizeWithShadow);
			expect(icon?.height).toBe(layout.mode.iconSizeWithShadow);
		},
	);

	it("keeps an occupied slot Cell-owned, including during passive batch detachment", () => {
		expect(pageSurfaceOwner(true, false)).toBe("cell");
	});

	it("uses the vacancy layer only for empty slots and the primary dragged Cell placeholder", () => {
		expect(pageSurfaceOwner(false, false)).toBe("vacancy");
		expect(pageSurfaceOwner(true, true)).toBe("vacancy");
	});

	it("keeps a transparent detached Cell icon-only while material bricks follow the Cell", () => {
		expect(resolveDetachedBrickVisibility("page-only", true)).toBe(false);
		expect(resolveDetachedBrickVisibility("follow-cell", true)).toBe(true);
		expect(resolveDetachedBrickVisibility("follow-cell", false)).toBe(false);
	});

	it("stretches the selected original texture over the complete runtime Cell", () => {
		const brick = createPageBrick(DEFAULT_DESKTOP_LAYOUT, pageBricks, 0).foreground;
		const vacancy = createPageVacancyView(DEFAULT_DESKTOP_LAYOUT, pageBricks, 0);

		expect({ width: brick.width, height: brick.height }).toEqual({
			width: CELL_WIDTH,
			height: CELL_HEIGHT,
		});
		expect({ width: vacancy.brick.width, height: vacancy.brick.height }).toEqual({
			width: CELL_WIDTH,
			height: CELL_HEIGHT,
		});
	});

	it("blends Gaussian foregrounds once above their unchanged backdrop", () => {
		vi.stubGlobal("document", {
			createElement: () => ({ width: 0, height: 0, getContext: () => null }),
		});
		vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);
		const renderer = new ThemeSurfaceRenderer({
			resolveOutput: () => Texture.WHITE,
		} as unknown as ThemeBackdropRenderer);
		try {
			const transition = createPageBrickTransition(
				DEFAULT_DESKTOP_LAYOUT,
				aeroLauncherTheme.modes[12].pageBricks,
				0,
				renderer,
			);
			expect(transition.kind).toBe("foreground-blend");
			if (transition.kind !== "foreground-blend") throw new Error("Expected foreground blend");
			expect(transition.root.children).toEqual([transition.mesh]);
			expect(transition.mesh).toBeInstanceOf(Mesh);
			expect({ x: transition.mesh.scale.x, y: transition.mesh.scale.y }).toEqual({
				x: CELL_WIDTH,
				y: CELL_HEIGHT,
			});
			const cell = createThemedCellView(
				app,
				0,
				aeroLauncherTheme,
				aeroLauncherTheme.modes[12],
				DEFAULT_DESKTOP_LAYOUT,
				{ icons, surfaceRenderer: renderer },
			);
			beginCellBrickTextureTransition(cell, 1);
			expect(cell.brick?.visible).toBe(false);
			expect(cell.brickTransitionSurface?.root.alpha).toBe(1);
			sampleCellBrickTextureTransition(cell, 0.4);
			if (cell.brickTransitionSurface?.kind !== "foreground-blend") {
				throw new Error("Expected Cell foreground blend");
			}
			expect(cell.brickTransitionSurface.uniforms.uniforms.uProgress).toBeCloseTo(0.4);
			expect(cell.brickTransitionSurface.root.alpha).toBe(1);
			sampleCellBrickTextureTransition(cell, 1);
			expect(cell.brick?.visible).toBe(true);
			expect(cell.brickTransitionSurface.root.visible).toBe(false);
		} finally {
			renderer.destroy();
			vi.restoreAllMocks();
			vi.unstubAllGlobals();
		}
	});

	it.each([9, 12, 16, 20] as const)(
		"builds the rotate-page boundary source as a complete empty %i-mode surface",
		(mode) => {
			const layout = createDesktopLayout(mode);
			const bricks = theme.modes[mode].pageBricks;
			const boundary = new Container();
			populateBoundaryEmptyPage(boundary, layout, bricks);
			const firstVacancy = createPageVacancyView(layout, bricks, 0);

			expect(boundary.children).toHaveLength(layout.mode.capacity);
			expect({ x: boundary.children[0]!.x, y: boundary.children[0]!.y }).toEqual({
				x: firstVacancy.container.x,
				y: firstVacancy.container.y,
			});
		},
	);

	it("keeps placeholder feedback separate from the unlock transform", () => {
		const vacancy = createPageVacancyView(DEFAULT_DESKTOP_LAYOUT, pageBricks, 0);
		vacancy.feedbackRoot.scale.set(0.25);
		vacancy.unlockRoot.scale.set(0.9);

		expect(vacancy.feedbackRoot.scale.x).toBe(0.25);
		expect(vacancy.unlockRoot.scale.x).toBe(0.9);
	});

	it("keeps all page bricks below all Cell content while both roots share motion", () => {
		const cell = createCellView(app, 0);
		const brickLayer = new Container();
		const contentLayer = new Container();
		attachCellView(cell, contentLayer, brickLayer);
		cell.brickRoot.scale.set(0);
		styleCellViewForLocation(cell, { kind: "page", pageIndex: 0, slotIndex: 0 }, false);

		for (const surface of [cell.brick, cell.brickTransition!, cell.touchDownShade]) {
			expect({ width: surface.width, height: surface.height }).toEqual({
				width: CELL_WIDTH,
				height: CELL_HEIGHT,
			});
		}
		expect(cell.brickRoot.visible).toBe(true);
		expect(cell.brickRoot.scale.x).toBe(1);
		expect(cell.brickRoot.scale.y).toBe(1);
		expect(cell.brick.parent).toBe(cell.brickSurface.root);
		expect(cell.brickTransition?.parent).toBe(cell.brickTransitionSurface.root);
		expect(cell.brickSurface.root.parent).toBe(cell.brickRoot);
		expect(cell.brickTransitionSurface.root.parent).toBe(cell.brickRoot);
		expect(cell.brickRoot.parent).toBe(cell.brickUnlockRoot);
		expect(cell.brickUnlockRoot.parent).toBe(cell.brickContainer);
		expect(cell.brickContainer.parent).toBe(brickLayer);
		expect(cell.content.parent).toBe(cell.unlockRoot);
		expect(cell.label.parent).toBe(cell.unlockRoot);
		expect(cell.unlockRoot.parent).toBe(cell.container);
		expect(cell.container.parent).toBe(contentLayer);

		setCellPosition(cell, { x: 320, y: 480 }, 60);
		expect({ x: cell.brickContainer.x, y: cell.brickContainer.y }).toEqual({
			x: cell.container.x,
			y: cell.container.y,
		});
		expect(cell.brickContainer.scale.x).toBe(cell.container.scale.x);
		expect(cell.brickContainer.tint).toBe(cell.container.tint);
	});

	it("orders each complete Cell as one painter-depth pair during unlock", () => {
		const far = createCellView(app, 0);
		const near = createCellView(app, 1);
		const unlockDepthLayer = new Container({ sortableChildren: true });
		attachCellView(near, unlockDepthLayer);
		attachCellView(far, unlockDepthLayer);
		setCellRenderOrder(far, -100);
		setCellRenderOrder(near, 100);

		unlockDepthLayer.sortChildren();

		expect(unlockDepthLayer.children).toEqual([
			far.brickContainer,
			far.container,
			near.brickContainer,
			near.container,
		]);
	});

	it("removes the page brick when the same complete cell enters the dock", () => {
		const cell = createCellView(app, 0);
		cell.brickRoot.scale.set(0);
		styleCellViewForLocation(cell, { kind: "dock", slotIndex: 0 }, false);

		expect(cell.brickRoot.visible).toBe(false);
		expect(cell.brickRoot.scale.x).toBe(1);
		expect(cell.brickRoot.scale.y).toBe(1);
	});

	it("keeps Dock replacement feedback on Y without changing Z or scale", () => {
		const cell = createCellView(app, 0);
		setCellPosition(cell, { x: 540, y: 2079 }, 0);
		cell.presentationOffset.y = -105;
		syncCellSpatial(cell);

		expect(cell.container.x).toBe(540);
		expect(cell.container.y).toBe(1974);
		expect(cell.container.scale.x).toBe(1);
		expect(cell.spatial.position.z).toBe(0);
	});

	it("commits Dock presentation feedback into spatial state before landing", () => {
		const cell = createCellView(app, 0);
		setCellPosition(cell, { x: 540, y: 2079 }, 0);
		cell.presentationOffset.y = -105;
		syncCellSpatial(cell);
		const before = {
			x: cell.container.x,
			y: cell.container.y,
			scale: cell.container.scale.x,
		};

		commitCellPresentationOffset(cell);

		expect(cell.presentationOffset).toEqual({ x: 0, y: 0, z: 0 });
		expect(cell.spatial.position).toEqual({ x: 540, y: 1974, z: 0 });
		expect({
			x: cell.container.x,
			y: cell.container.y,
			scale: cell.container.scale.x,
		}).toEqual(before);
	});

	it("keeps press scaling on the icon subtree without shrinking the brick", () => {
		const cell = createCellView(app, 0);
		cell.iconScale = 0.99;
		syncCellSpatial(cell);

		expect(cell.content.scale.x).toBe(0.99);
		expect(cell.container.scale.x).toBe(1);
		expect(cell.brickRoot.scale.x).toBe(1);
	});

	it("combines the original Z+60 drag lift with the whole-Cell presentation scale", () => {
		const cell = createCellView(app, 0);
		cell.spatial.position.z = 60;
		cell.presentationScale = 1.08;
		syncCellSpatial(cell);

		expect(cell.container.scale.x).toBeCloseTo(perspectiveScaleAtZ(60) * 1.08);
		expect(cell.brickContainer.scale.x).toBe(cell.container.scale.x);
		expect(cell.container.scale.x).toBeGreaterThan(1.09);
	});

	it("keeps lifted shadow and overlay as independent brick layers through lift and fall", () => {
		const cell = createCellView(app, 0);
		expect(cell.liftShadow).toBeInstanceOf(Sprite);
		expect(cell.liftOverlay).toBeInstanceOf(Sprite);
		expect(cell.liftShadow?.visible).toBe(false);
		expect(cell.liftOverlay?.visible).toBe(false);
		expect(cell.brickRoot.children).toEqual([
			cell.liftShadow,
			cell.brickSurface.root,
			cell.brickTransitionSurface.root,
			cell.liftOverlay,
		]);

		setCellLiftProgress(cell, 0.4);
		expect(cell.liftProgress).toBe(0.4);
		expect(cell.liftShadow).toMatchObject({ alpha: 0.4, visible: true });
		expect(cell.liftOverlay).toMatchObject({ alpha: 0.4, visible: true });

		const childScale = cell.liftShadow?.scale.x;
		cell.brickRoot.scale.set(0);
		expect(cell.liftShadow?.scale.x).toBe(childScale);
		setCellLiftProgress(cell, 0);
		expect(cell.liftShadow?.visible).toBe(false);
		expect(cell.liftOverlay?.visible).toBe(false);
	});

	it("composes passive slot-motion scale and color with the Cell presentation", () => {
		const cell = createCellView(app, 0);
		cell.presentationScale = 1.08;
		cell.slotMotionScale = 0.5;
		cell.slotMotionColorMultiplier = 0.7;
		syncCellSpatial(cell);

		expect(cell.container.scale.x).toBeCloseTo(0.54);
		expect(cell.container.tint).toBe(0xb3b3b3);
		expect(cell.brickContainer.tint).toBe(0xb3b3b3);
		expect(cell.brickRoot.scale.x).toBe(1);
	});

	it("uses the original textureless touch-down shade only on desktop pages", () => {
		const cell = createCellView(app, 0);
		cell.touchDownShade.visible = true;

		expect(cell.touchDownShade.texture).toBe(Texture.WHITE);
		expect(cell.touchDownShade.tint).toBe(0x000000);
		expect(cell.touchDownShade.alpha).toBe(0.1);

		styleFolderChildView(cell);

		expect(cell.brickRoot.visible).toBe(false);
		expect(cell.touchDownShade.visible).toBe(false);
	});

	it.each([16, 20] as const)(
		"keeps opened-folder children on fixed MODE_9 content metrics over a MODE_%i desktop",
		(mode) => {
			const layout = createDesktopLayout(mode);
			const cell = createThemedCellView(app, 0, theme, theme.modes[mode], layout, {
				contentMetrics: FOLDER_CELL_CONTENT_METRICS,
				brickSurface: "none",
				icons,
			});
			const icon = cell.content.children[0];

			expect(icon).toBeInstanceOf(Sprite);
			expect(icon?.width).toBe(FOLDER_CELL_CONTENT_METRICS.iconSizeWithShadow);
			expect(icon?.height).toBe(FOLDER_CELL_CONTENT_METRICS.iconSizeWithShadow);
			expect(cell.contentMetrics).toBe(FOLDER_CELL_CONTENT_METRICS);
			expect(cell.brickSurface).toBeUndefined();
			expect(cell.brickTransitionSurface).toBeUndefined();
			expect(cell.brickRoot.children).toHaveLength(0);
			expect(cell.liftShadow).toBeUndefined();
			expect(cell.liftOverlay).toBeUndefined();
			styleFolderChildView(cell);
			expect(cell.label.style.fontSize).toBe(FOLDER_CELL_CONTENT_METRICS.labelFontSize);
		},
	);

	it("keeps a cell's committed texture while drag sorting changes its logical slot", () => {
		const cell = createCellView(app, 0);
		const committedTexture = cell.brick.texture;

		styleCellViewForLocation(cell, { kind: "page", pageIndex: 0, slotIndex: 1 }, false);

		expect(cell.brickTextureSlotIndex).toBe(0);
		expect(cell.brick.texture).toBe(committedTexture);
	});

	it("commits the final slot with the original 300ms-style old-texture cover", () => {
		const cell = createCellView(app, 0);
		const transition = beginCellBrickTextureTransition(cell, 1);

		expect(transition).toEqual({ fromSlotIndex: 0, toSlotIndex: 1 });
		expect(cell.brickTextureSlotIndex).toBe(1);
		expect(cell.brickTransition?.visible).toBe(true);

		sampleCellBrickTextureTransition(cell, 0.4);
		expect(cell.brickTransitionSurface.root.alpha).toBeCloseTo(0.6);
		sampleCellBrickTextureTransition(cell, 1);
		expect(cell.brickTransition?.visible).toBe(false);
	});

	it("does not schedule a texture commit when the final slot keeps the same pattern", () => {
		expect(planPageBrickTextureCommit(0, 0, pageBricks.length)).toBeUndefined();
		expect(planPageBrickTextureCommit(0, 12, pageBricks.length)).toBeUndefined();
	});
});
