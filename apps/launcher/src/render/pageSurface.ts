import { Container, Sprite, Texture } from "pixi.js";
import { cellCenter, type DesktopLayout } from "../layout/design";
import {
	themeSurfaceForegroundUrl,
	type LauncherThemeInteraction,
	type PageBrickSurfaces,
	type ThemeRgba,
} from "../theme/contract";
import { type ScreenUnlockShadowRenderer, type ScreenUnlockShadowView } from "./screenUnlockShadow";
import {
	createThemeSurface,
	createThemeSurfaceForegroundOverlay,
	ThemeSurfaceRenderer,
	type ThemeSurfaceForegroundTransition,
	type ThemeSurfaceView,
} from "./themeSurface";

export type PageSurfaceOwner = "cell" | "vacancy";

export interface PageBrickTextureCommit {
	fromSlotIndex: number;
	toSlotIndex: number;
}

export interface PageVacancyView {
	container: Container;
	feedbackRoot: Container;
	unlockRoot: Container;
	screenUnlockShadow: ScreenUnlockShadowView | undefined;
	surface: ThemeSurfaceView;
	brick: Sprite;
}

/**
 * Source: original `Cell.q(false)` (`view/i0/a.java`) moves a passive sorting
 * Cell's own brick into that Cell while it is detached from the PageView batch;
 * it does not expose a second brick at the destination slot. Only the primary
 * dragged Cell yields its logical slot to the vacancy layer.
 */
export function pageSurfaceOwner(hasCell: boolean, cellIsDragged: boolean): PageSurfaceOwner {
	return hasCell && !cellIsDragged ? "cell" : "vacancy";
}

/** Keeps theme-specific detached-Cell drawing out of drag and slot topology models. */
export function resolveDetachedBrickVisibility(
	policy: LauncherThemeInteraction["detachedBrick"],
	requestedByTarget: boolean,
) {
	return policy === "follow-cell" && requestedByTarget;
}

export function pageBrickTextureSlot(slotIndex: number, textureCount: number) {
	return slotIndex % textureCount;
}

export function planPageBrickTextureCommit(
	currentSlotIndex: number,
	targetSlotIndex: number,
	textureCount: number,
): PageBrickTextureCommit | undefined {
	const fromSlotIndex = pageBrickTextureSlot(currentSlotIndex, textureCount);
	const toSlotIndex = pageBrickTextureSlot(targetSlotIndex, textureCount);
	return fromSlotIndex === toSlotIndex ? undefined : { fromSlotIndex, toSlotIndex };
}

export function pageBrickSurface(surfaces: PageBrickSurfaces, slotIndex: number) {
	return surfaces[pageBrickTextureSlot(slotIndex, surfaces.length)]!;
}

export function pageBrickTexture(surfaces: PageBrickSurfaces, slotIndex: number) {
	return Texture.from(themeSurfaceForegroundUrl(pageBrickSurface(surfaces, slotIndex)));
}

/**
 * Source: original `CellOnPage` (`view/i0/h.java`) constructs the normal brick
 * mesh from `LayoutProperty.cell_width × cell_height` and then assigns the
 * selected `backN.png`; source pixels never define the on-screen brick bounds.
 */
export function createPageBrick(
	layout: Readonly<DesktopLayout>,
	surfaces: PageBrickSurfaces,
	slotIndex: number,
	surfaceRenderer?: ThemeSurfaceRenderer,
) {
	const spec = pageBrickSurface(surfaces, slotIndex);
	return createThemeSurface(spec, layout.cellWidth, layout.cellHeight, surfaceRenderer);
}

/** Texture slots use an old-foreground cover; composite slots blend both foregrounds once. */
export function createPageBrickTransition(
	layout: Readonly<DesktopLayout>,
	surfaces: PageBrickSurfaces,
	slotIndex: number,
	surfaceRenderer?: ThemeSurfaceRenderer,
): ThemeSurfaceForegroundTransition {
	const spec = pageBrickSurface(surfaces, slotIndex);
	if (spec.kind === "backdrop-composite") {
		if (!surfaceRenderer)
			throw new Error("Backdrop foreground blend requires ThemeSurfaceRenderer");
		return surfaceRenderer.createForegroundBlend(spec, layout.cellWidth, layout.cellHeight);
	}
	return createThemeSurfaceForegroundOverlay(spec, layout.cellWidth, layout.cellHeight);
}

export function createPageVacancyView(
	layout: Readonly<DesktopLayout>,
	surfaces: PageBrickSurfaces,
	slotIndex: number,
	surfaceRenderer?: ThemeSurfaceRenderer,
	unlockShadow?: Readonly<{
		color: ThemeRgba;
		renderer: ScreenUnlockShadowRenderer;
	}>,
): PageVacancyView {
	const container = new Container({ position: cellCenter(layout, slotIndex) });
	const unlockRoot = new Container();
	const feedbackRoot = new Container();
	const surface = createPageBrick(layout, surfaces, slotIndex, surfaceRenderer);
	const screenUnlockShadow = unlockShadow?.renderer.create(
		layout.cellWidth,
		layout.cellHeight,
		unlockShadow.color,
	);
	feedbackRoot.addChild(surface.root);
	if (screenUnlockShadow) feedbackRoot.addChild(screenUnlockShadow.mesh);
	unlockRoot.addChild(feedbackRoot);
	container.addChild(unlockRoot);
	return {
		brick: surface.foreground,
		container,
		feedbackRoot,
		screenUnlockShadow,
		surface,
		unlockRoot,
	};
}

/**
 * Source: original `PageScrollAnimationRotatePage.x()` creates one page from
 * an empty item list; base `PageScrollAnimation.a(int)` reuses it for logical
 * page -1 and pageCount during boundary overscroll.
 */
export function populateBoundaryEmptyPage(
	page: Container,
	layout: Readonly<DesktopLayout>,
	surfaces: PageBrickSurfaces,
	surfaceRenderer?: ThemeSurfaceRenderer,
) {
	if (page.children.length > 0) throw new Error("Boundary empty page is already populated");
	for (let slotIndex = 0; slotIndex < layout.mode.capacity; slotIndex++) {
		page.addChild(createPageVacancyView(layout, surfaces, slotIndex, surfaceRenderer).container);
	}
}
