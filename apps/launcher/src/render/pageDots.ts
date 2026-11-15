import { Container, Graphics, Sprite, Texture } from "pixi.js";
import { DEFAULT_DESKTOP_LAYOUT, pageDotCenterX, type DesktopLayout } from "../layout/design";
import type { LauncherThemeAssets } from "../theme/contract";
import {
	applySpatialNode,
	createSpatialNode,
	placeNodeAtScreenPoint,
	type SpatialNode,
} from "./spatial";

export interface PageDotsView {
	pageCount: number;
	y: number;
	root: Container;
	movingDotRoot: Container;
	movingDotSpatial: SpatialNode;
	dotSize: number;
	dotSpacing: number;
	viewportWidth: number;
	camera: Readonly<DesktopLayout["camera"]>;
}

export function setPageDotsAlpha(view: PageDotsView, alpha: number) {
	const nextAlpha = Math.min(1, Math.max(0, alpha));
	view.root.alpha = nextAlpha;
	view.root.visible = nextAlpha > 0;
}

export function createPageDots(
	pageCount: number,
	y: number,
	assets: Readonly<LauncherThemeAssets["pageDots"]>,
	layout: Pick<DesktopLayout, "viewport" | "camera" | "pageDots"> = DEFAULT_DESKTOP_LAYOUT,
): PageDotsView {
	const { size: dotSize, spacing: dotSpacing, maskRadius: dotMaskRadius } = layout.pageDots;
	const viewportWidth = layout.viewport.width;
	const root = new Container();
	root.alpha = 0;
	root.visible = false;
	const maskRoot = new Graphics();
	const shadowRoot = new Container();

	for (let index = 0; index < pageCount; index++) {
		const x = pageDotCenterX(pageCount, index, viewportWidth, dotSize, dotSpacing);
		const dot = new Sprite(Texture.from(assets.fixed));
		dot.anchor.set(0.5);
		dot.position.set(x, y);
		dot.width = dotSize;
		dot.height = dotSize;
		root.addChild(dot);

		maskRoot.circle(x, y, dotMaskRadius).fill(0xffffff);

		const shadow = new Sprite(Texture.from(assets.shadow));
		shadow.anchor.set(0.5);
		shadow.position.set(x, y);
		shadow.width = dotSize;
		shadow.height = dotSize;
		shadowRoot.addChild(shadow);
	}

	const movingDot = new Sprite(Texture.from(assets.moving));
	movingDot.anchor.set(0.5);
	movingDot.width = dotSize;
	movingDot.height = dotSize;
	const movingDotRoot = new Container({
		position: { x: pageDotCenterX(pageCount, 0, viewportWidth, dotSize, dotSpacing), y },
	});
	const movingDotSpatial = createSpatialNode({
		x: pageDotCenterX(pageCount, 0, viewportWidth, dotSize, dotSpacing),
		y,
		z: 0,
	});
	movingDotRoot.addChild(movingDot);
	movingDotRoot.mask = maskRoot;
	root.addChild(maskRoot, movingDotRoot, shadowRoot);

	return {
		pageCount,
		y,
		root,
		movingDotRoot,
		movingDotSpatial,
		dotSize,
		dotSpacing,
		viewportWidth,
		camera: layout.camera,
	};
}

export function syncPageDots(
	view: PageDotsView,
	pageOffset: number,
	pageStride: number,
	depthZ = 0,
) {
	const progress = Math.min(view.pageCount - 1, Math.max(0, -pageOffset / pageStride));
	const screenCenter = {
		x:
			pageDotCenterX(view.pageCount, 0, view.viewportWidth, view.dotSize, view.dotSpacing) +
			progress * (view.dotSize + view.dotSpacing),
		y: view.y,
	};
	// Source: original `DotView.e()` scales `movedDotNode` to 0.9 while its
	// translation and sibling stencil holes stay fixed. Inverse-projecting the
	// center preserves that geometry while retaining real Z in our renderer.
	placeNodeAtScreenPoint(view.movingDotSpatial, screenCenter, depthZ, view.camera);
	applySpatialNode(view.movingDotRoot, view.movingDotSpatial, view.camera);
}
