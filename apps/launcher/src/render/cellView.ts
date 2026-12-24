import { Container, Sprite, Text, Texture } from "pixi.js";
import { ORIGINAL_INTERACTION } from "../animation/interaction";
import { isLauncherFolder, type LauncherItem } from "../domain/apps";
import type { SlotLocation } from "../interaction/slots";
import {
	cellCenter,
	cellIconOffsetY,
	cellLiftShadowSize,
	type CellContentMetrics,
	type DesktopLayout,
} from "../layout/design";
import type { LauncherTheme, LauncherThemeModeAssets, ThemeTextStyle } from "../theme/contract";
import { pixiThemeTextStyle } from "../theme/text";
import { createFolderPreview } from "./folderView";
import {
	createPageBrick,
	createPageBrickTransition,
	pageBrickSurface,
	pageBrickTexture,
	pageBrickTextureSlot,
	planPageBrickTextureCommit,
} from "./pageSurface";
import { ScreenUnlockShadowRenderer, type ScreenUnlockShadowView } from "./screenUnlockShadow";
import type { SearchMagnifierRenderer, SearchMagnifierView } from "./searchMagnifier";
import {
	SENSED_ICON_SHADOW_FOLDER_MASK_URL,
	SensedIconShadowRenderer,
	type SensedIconShadowSource,
	type SensedIconShadowView,
} from "./sensedIconShadow";
import {
	applySpatialNode,
	createSpatialNode,
	placeNodeAtScreenPoint,
	projectPoint,
	type SpatialNode,
} from "./spatial";
import type { ThemeIconTextureResolver } from "./themeIconRenderer";
import {
	ThemeSurfaceRenderer,
	type ThemeSurfaceForegroundTransition,
	type ThemeSurfaceView,
} from "./themeSurface";

export interface CellView {
	item: LauncherItem;
	/** Content presentation root. PageView keeps this above its shared brick layer. */
	container: Container;
	/** Brick presentation root. It mirrors `container` but may have a different parent. */
	brickContainer: Container;
	spatial: SpatialNode;
	presentationOffset: SpatialNode["position"];
	unlockRoot: Container;
	screenUnlockShadow: ScreenUnlockShadowView | undefined;
	sensedIconShadow: SensedIconShadowView | undefined;
	searchMagnifier: SearchMagnifierView | undefined;
	brickUnlockRoot: Container;
	brickRoot: Container;
	brickSurface: ThemeSurfaceView | undefined;
	brickTransitionSurface: ThemeSurfaceForegroundTransition | undefined;
	brick: Sprite | undefined;
	brickTransition: Sprite | undefined;
	brickTextureSlotIndex: number;
	liftShadow: Sprite | undefined;
	liftOverlay: Sprite | undefined;
	liftProgress: number;
	content: Container;
	/** App icon or closed-folder preview that consumes the name-dependent offset. */
	itemVisual: Container | Sprite;
	folderPreview: Container | undefined;
	label: Text;
	showAppName: boolean;
	touchDownShade: Sprite;
	presentationScale: number;
	slotMotionScale: number;
	slotMotionColorMultiplier: number;
	iconScale: number;
	readonly theme: LauncherTheme;
	readonly modeAssets: LauncherThemeModeAssets;
	readonly layout: DesktopLayout;
	readonly contentMetrics: CellContentMetrics;
	readonly surfaceRenderer: ThemeSurfaceRenderer | undefined;
}

export interface CreateCellViewOptions {
	readonly contentMetrics?: Readonly<CellContentMetrics>;
	readonly surfaceRenderer?: ThemeSurfaceRenderer;
	readonly screenUnlockShadowRenderer?: ScreenUnlockShadowRenderer;
	readonly sensedIconShadowRenderer?: SensedIconShadowRenderer;
	readonly searchMagnifierRenderer?: SearchMagnifierRenderer;
	readonly brickSurface?: "page" | "none";
	readonly showAppName?: boolean;
	readonly icons: ThemeIconTextureResolver;
}

export type CellViewWithPageBrick = CellView & {
	brickSurface: ThemeSurfaceView;
	brickTransitionSurface: ThemeSurfaceForegroundTransition;
	brick: Sprite;
	brickTransition: Sprite | undefined;
};

export function hasPageBrickSurfaces(view: CellView): view is CellViewWithPageBrick {
	return Boolean(view.brickSurface && view.brickTransitionSurface && view.brick);
}

export interface CellBrickTextureTransition {
	fromSlotIndex: number;
	toSlotIndex: number;
}

function createItemContent(
	item: LauncherItem,
	modeAssets: Readonly<LauncherThemeModeAssets>,
	layout: Readonly<DesktopLayout>,
	contentMetrics: Readonly<CellContentMetrics>,
	icons: ThemeIconTextureResolver,
) {
	const content = new Container();
	if (!isLauncherFolder(item)) {
		const icon = new Sprite(icons.textureFor(item));
		icon.anchor.set(0.5);
		// Source: original `Cell.f(0)` creates the icon node at
		// `icon_size_with_shadow`, not `icon_size_origin`. The latter is only the
		// 192/138px artwork inside the cached 246/178px shadow canvas.
		icon.width = contentMetrics.iconSizeWithShadow;
		icon.height = contentMetrics.iconSizeWithShadow;
		content.addChild(icon);
		return { content, itemVisual: icon, folderPreview: undefined };
	}

	const folderPreview = createFolderPreview(item, modeAssets, layout, icons);
	content.addChild(folderPreview);
	return { content, itemVisual: folderPreview, folderPreview };
}

function sensedIconShadowSource(item: LauncherItem): SensedIconShadowSource {
	return isLauncherFolder(item)
		? {
				key: SENSED_ICON_SHADOW_FOLDER_MASK_URL,
				texture: Texture.from(SENSED_ICON_SHADOW_FOLDER_MASK_URL),
			}
		: { key: item.iconUrl, texture: Texture.from(item.iconUrl) };
}

function applyLabelTheme(label: Text, token: Readonly<ThemeTextStyle>) {
	const style = pixiThemeTextStyle(token);
	label.style.fill = style.fill;
	label.style.fontWeight = style.fontWeight;
	label.style.dropShadow = style.dropShadow;
	label.alpha = token.alpha ?? 1;
}

function createCellLiftSprite(texture: string, width: number, height: number) {
	const sprite = Sprite.from(texture);
	sprite.anchor.set(0.5);
	sprite.width = width;
	sprite.height = height;
	sprite.alpha = 0;
	sprite.visible = false;
	return sprite;
}

export function createCellView(
	item: LauncherItem,
	index: number,
	theme: LauncherTheme,
	modeAssets: LauncherThemeModeAssets,
	layout: DesktopLayout,
	options: Readonly<CreateCellViewOptions>,
): CellView {
	const contentMetrics = options.contentMetrics ?? layout.mode;
	const center = cellCenter(layout, index);
	const container = new Container();
	const brickContainer = new Container();
	const spatial = createSpatialNode({ x: center.x, y: center.y, z: 0 });
	applySpatialNode(container, spatial, layout.camera);
	applySpatialNode(brickContainer, spatial, layout.camera);
	const unlockRoot = new Container();
	const brickUnlockRoot = new Container();

	const brickRoot = new Container();
	const brickSurface =
		options.brickSurface === "none"
			? undefined
			: createPageBrick(layout, modeAssets.pageBricks, index, options.surfaceRenderer);
	const brickTransitionSurface =
		options.brickSurface === "none"
			? undefined
			: createPageBrickTransition(layout, modeAssets.pageBricks, index, options.surfaceRenderer);
	const brick = brickSurface?.foreground;
	const brickTransition =
		brickTransitionSurface?.kind === "foreground-blend"
			? undefined
			: brickTransitionSurface?.foreground;
	const liftAssets = options.brickSurface === "none" ? undefined : modeAssets.cellLift;
	const liftShadowSize = liftAssets
		? cellLiftShadowSize(layout, liftAssets.shadow.geometry)
		: undefined;
	const liftShadow =
		liftAssets && liftShadowSize
			? createCellLiftSprite(liftAssets.shadow.texture, liftShadowSize.width, liftShadowSize.height)
			: undefined;
	const liftOverlay = liftAssets?.overlay
		? createCellLiftSprite(liftAssets.overlay, layout.cellWidth, layout.cellHeight)
		: undefined;
	// Source: original `LayerManager` assigns PressUpShadow `base+12`, normal
	// background `base+13`, and BackgroundOverlay `base+15`; Cell content uses
	// later layers. Preserve that order without merging any surface ownership.
	// Shadow geometry is already resolved by the theme contract: reachable phone
	// branches use Launcher XML ratios, while an explicit dormant-asset phone
	// adaptation may preserve its package-local shadow/content frame instead.
	if (liftShadow) brickRoot.addChild(liftShadow);
	if (brickSurface && brickTransitionSurface) {
		brickTransitionSurface.root.visible = false;
		if (brickTransition) brickTransition.visible = false;
		brickRoot.addChild(brickSurface.root, brickTransitionSurface.root);
	}
	if (liftOverlay) brickRoot.addChild(liftOverlay);
	const { content, itemVisual, folderPreview } = createItemContent(
		item,
		modeAssets,
		layout,
		contentMetrics,
		options.icons,
	);
	const screenUnlockShadow = options.screenUnlockShadowRenderer?.create(
		layout.cellWidth,
		layout.cellHeight,
		theme.tokens.unlock.cellShadowInitialColor,
	);
	const sensedIconShadow = options.sensedIconShadowRenderer?.create(
		sensedIconShadowSource(item),
		contentMetrics.iconSizeWithShadow,
	);
	// Source: 8.5.3 Cell.A() recognizes only the Quick Search package. Keep
	// Search in the ordinary Cell/item model; only its presentation is special.
	const searchMagnifier =
		!isLauncherFolder(item) && item.id === "search"
			? options.searchMagnifierRenderer?.create()
			: undefined;

	const label = new Text({
		text: item.name,
		anchor: 0.5,
		position: { x: 0, y: contentMetrics.labelCenterOffsetY },
		style: {
			...pixiThemeTextStyle(theme.tokens.cellLabel),
			fontFamily: "Smartisan Compact CNS, sans-serif",
			fontSize: contentMetrics.labelFontSize,
		},
	});
	label.alpha = theme.tokens.cellLabel.alpha ?? 1;

	// Source: `Cell.C(22)` creates `cell_TouchDownShadow_rect` with a
	// `GlobalColorMaterial`; `CellAnimation.g` sets it to black at alpha 0.1.
	// It is deliberately textureless: `brick_up_overlay.png` belongs to the
	// lifted-background node and is not a press-state asset.
	const touchDownShade = Sprite.from(Texture.WHITE);
	touchDownShade.anchor.set(0.5);
	touchDownShade.width = layout.cellWidth;
	touchDownShade.height = layout.cellHeight;
	touchDownShade.tint = 0x000000;
	touchDownShade.alpha = ORIGINAL_INTERACTION.pressedShadeAlpha;
	touchDownShade.visible = false;

	// Source: `PageView.draw()` renders its batched CellRect backgrounds before
	// it draws child Cell content. The Web roots are separate so attached page
	// bricks can preserve that render queue while sharing the same motion.
	// The live lens is a sampled background, not part of the icon artwork or
	// the page brick. Put it below the brick so an opaque dragged brick cannot
	// become a window into the lower desktop; hiding brickRoot leaves the lens.
	if (searchMagnifier) brickUnlockRoot.addChild(searchMagnifier.mesh);
	brickUnlockRoot.addChild(brickRoot);
	// Source: `Cell.v()` creates `shadowlist` one layer behind the icon/folder,
	// while the unlock-only CellRect remains after icon content and before text.
	if (sensedIconShadow) unlockRoot.addChild(sensedIconShadow.root);
	unlockRoot.addChild(content);
	if (screenUnlockShadow) unlockRoot.addChild(screenUnlockShadow.mesh);
	unlockRoot.addChild(label, touchDownShade);
	brickContainer.addChild(brickUnlockRoot);
	container.addChild(unlockRoot);
	const view: CellView = {
		item,
		container,
		brickContainer,
		spatial,
		presentationOffset: { x: 0, y: 0, z: 0 },
		unlockRoot,
		screenUnlockShadow,
		sensedIconShadow,
		searchMagnifier,
		brickUnlockRoot,
		brickRoot,
		brickSurface,
		brickTransitionSurface,
		brick,
		brickTransition,
		brickTextureSlotIndex: pageBrickTextureSlot(index, modeAssets.pageBricks.length),
		liftShadow,
		liftOverlay,
		liftProgress: 0,
		content,
		itemVisual,
		folderPreview,
		label,
		showAppName: options.showAppName ?? true,
		touchDownShade,
		presentationScale: 1,
		slotMotionScale: 1,
		slotMotionColorMultiplier: 1,
		iconScale: 1,
		theme,
		modeAssets,
		layout,
		contentMetrics,
		surfaceRenderer: options.surfaceRenderer,
	};
	setCellAppNameVisibility(view, view.showAppName);
	return view;
}

/**
 * Applies the original `SHOW_APP_NAME` presentation to one complete Cell.
 * Source: `Cell.a(boolean)` attaches/removes `cell_AppName_rect`, then calls
 * `Cell.a(int)`; that method keeps the Cell root fixed and switches only the
 * icon/closed-folder visual between `icon_offset_y` and
 * `icon_offset_y_without_app_name`. SMEngine local Y points upward, hence the
 * sign conversion at this Pixi render boundary. The independent sensed-shadow
 * node deliberately keeps its original `(0, 10)` location.
 */
export function setCellAppNameVisibility(view: CellView, showAppName: boolean) {
	view.showAppName = showAppName;
	const iconOffsetY = cellIconOffsetY(view.contentMetrics, showAppName);
	view.itemVisual.y = iconOffsetY === 0 ? 0 : -iconOffsetY;
	if (showAppName) {
		if (view.label.parent !== view.unlockRoot) {
			view.unlockRoot.addChildAt(
				view.label,
				Math.max(0, view.unlockRoot.getChildIndex(view.touchDownShade)),
			);
		}
		return;
	}
	view.label.removeFromParent();
}

/** Adds the optional runtime feature to a Cell created while it was disabled. */
export function attachSensedIconShadow(
	view: CellView,
	renderer: SensedIconShadowRenderer,
): SensedIconShadowView {
	if (view.sensedIconShadow) return view.sensedIconShadow;
	const shadow = renderer.create(
		sensedIconShadowSource(view.item),
		view.contentMetrics.iconSizeWithShadow,
	);
	view.sensedIconShadow = shadow;
	view.unlockRoot.addChildAt(shadow.root, 0);
	shadow.setIconScale(view.iconScale);
	return shadow;
}

export function detachSensedIconShadow(view: CellView) {
	view.sensedIconShadow?.destroy();
	view.sensedIconShadow = undefined;
}

/**
 * Samples the Cell's lifted-surface presentation independently from its Z and
 * whole-Cell scale. Source: `CellAnimation.b()` fades CellRect[16] from Alpha
 * 0→1 over the same 200ms lift; `CellAnimation.c(timeline, duration)` does the
 * same for non-Gaussian CellRect[18]. Release conversion reverses ownership
 * over the existing 300ms Cell fall transaction.
 */
export function setCellLiftProgress(view: CellView, progress: number) {
	const clamped = Math.max(0, Math.min(1, progress));
	view.liftProgress = clamped;
	for (const sprite of [view.liftShadow, view.liftOverlay]) {
		if (!sprite) continue;
		sprite.alpha = clamped;
		sprite.visible = clamped > 0;
	}
}

export function setCellPosition(
	view: CellView,
	point: Readonly<{ x: number; y: number }>,
	z = view.spatial.position.z,
) {
	view.spatial.position = { x: point.x, y: point.y, z };
	syncCellSpatial(view);
}

export function setCellScreenPosition(
	view: CellView,
	point: Readonly<{ x: number; y: number }>,
	z: number,
) {
	placeNodeAtScreenPoint(view.spatial, point, z, view.layout.camera);
	view.spatial.position.x -= view.presentationOffset.x;
	view.spatial.position.y -= view.presentationOffset.y;
	view.spatial.position.z -= view.presentationOffset.z;
	syncCellSpatial(view);
}

export function syncCellSpatial(view: CellView) {
	const presentation = {
		...view.spatial,
		position: cellWorldPosition(view),
		scale: view.presentationScale * view.slotMotionScale,
	};
	applySpatialNode(view.container, presentation, view.layout.camera);
	applySpatialNode(view.brickContainer, presentation, view.layout.camera);
	const colorChannel = Math.round(Math.max(0, Math.min(1, view.slotMotionColorMultiplier)) * 0xff);
	const tint = (colorChannel << 16) | (colorChannel << 8) | colorChannel;
	view.container.tint = tint;
	view.brickContainer.tint = tint;
	view.content.scale.set(view.iconScale);
	view.sensedIconShadow?.setIconScale(view.iconScale);
}

/**
 * Attaches the two coordinated Cell presentation roots. PageView supplies
 * distinct parents so every brick is rendered before every Cell's content;
 * single-layer consumers such as the unlock depth composition keep each
 * complete Cell adjacent and retain brick-before-content ordering.
 */
export function attachCellView(
	view: Readonly<CellView>,
	contentParent: Container,
	brickParent: Container = contentParent,
) {
	brickParent.addChild(view.brickContainer);
	contentParent.addChild(view.container);
}

/** Keeps a complete Cell pair adjacent when a landing must be inserted below another drag pair. */
export function attachCellViewAt(view: Readonly<CellView>, parent: Container, index: number) {
	parent.addChildAt(view.brickContainer, index);
	parent.addChildAt(view.container, index + 1);
}

/** Keeps the two roots of one complete Cell on the same painter-depth plane. */
export function setCellRenderOrder(view: Readonly<CellView>, renderOrder: number) {
	view.brickContainer.zIndex = renderOrder;
	view.container.zIndex = renderOrder;
}

export function destroyCellView(view: Readonly<CellView>) {
	view.screenUnlockShadow?.destroy();
	view.sensedIconShadow?.destroy();
	view.searchMagnifier?.destroy();
	// The label is intentionally detached while names are hidden, so the Cell
	// roots cannot own its teardown in that state. CellView always owns it.
	view.label.removeFromParent();
	view.label.destroy({ style: true });
	view.brickContainer.removeFromParent();
	view.container.removeFromParent();
	view.brickContainer.destroy({ children: true });
	view.container.destroy({ children: true });
}

export function cellWorldPosition(view: Readonly<CellView>) {
	return {
		x: view.spatial.position.x + view.presentationOffset.x,
		y: view.spatial.position.y + view.presentationOffset.y,
		z: view.spatial.position.z + view.presentationOffset.z,
	};
}

export function cellScreenPosition(view: Readonly<CellView>) {
	return projectPoint(cellWorldPosition(view), view.layout.camera);
}

/**
 * Transfers a temporary visual offset into the Cell's spatial position without
 * changing its projected frame. Landing can then own the complete motion with
 * no second presentation track still writing the same rendered transform.
 */
export function commitCellPresentationOffset(view: CellView) {
	view.spatial.position = cellWorldPosition(view);
	view.presentationOffset = { x: 0, y: 0, z: 0 };
	syncCellSpatial(view);
}

export function styleCellViewForLocation(
	view: CellView,
	location: SlotLocation,
	isDragged: boolean,
) {
	applyLabelTheme(view.label, view.theme.tokens.cellLabel);
	const isPage = location.kind === "page";
	if (!isDragged) {
		view.brickRoot.visible = isPage;
		view.brickRoot.scale.set(1);
	}
	if (!isPage) {
		view.touchDownShade.visible = false;
	}
	view.label.y = view.layout.mode.labelCenterOffsetY;
	view.label.style.fontSize = view.layout.mode.labelFontSize;
	view.touchDownShade.width = view.layout.cellWidth;
	view.touchDownShade.height = view.layout.cellHeight;
	setCellAppNameVisibility(view, view.showAppName);
}

export function styleFolderChildView(view: CellView) {
	applyLabelTheme(view.label, view.theme.tokens.folderChildLabel);
	view.brickRoot.visible = false;
	setCellLiftProgress(view, 0);
	view.touchDownShade.visible = false;
	view.label.y = view.layout.folder.cellContentMetrics.labelCenterOffsetY;
	view.label.style.fontSize = view.layout.folder.cellContentMetrics.labelFontSize;
	setCellAppNameVisibility(view, view.showAppName);
}

export function beginCellBrickTextureTransition(
	view: CellView,
	targetSlotIndex: number,
): CellBrickTextureTransition | undefined {
	const commit = planPageBrickTextureCommit(
		view.brickTextureSlotIndex,
		targetSlotIndex,
		view.modeAssets.pageBricks.length,
	);
	if (!commit) return undefined;
	if (!hasPageBrickSurfaces(view)) {
		throw new Error("A Cell without page brick surfaces cannot transition brick textures");
	}

	const fromSurface = pageBrickSurface(view.modeAssets.pageBricks, commit.fromSlotIndex);
	const toSurface = pageBrickSurface(view.modeAssets.pageBricks, commit.toSlotIndex);
	if (view.brickTransitionSurface.kind === "foreground-blend") {
		if (
			!view.surfaceRenderer ||
			fromSurface.kind !== "backdrop-composite" ||
			toSurface.kind !== "backdrop-composite"
		) {
			throw new Error("Foreground blend requires backdrop-composite brick surfaces");
		}
		view.surfaceRenderer.setForeground(view.brickSurface, toSurface);
		view.surfaceRenderer.setForegroundBlend(view.brickTransitionSurface, fromSurface, toSurface);
		view.brick.visible = false;
	} else if (view.surfaceRenderer) {
		view.surfaceRenderer.setForeground(view.brickTransitionSurface, fromSurface);
		view.surfaceRenderer.setForeground(view.brickSurface, toSurface);
	} else {
		view.brickTransition!.texture = pageBrickTexture(
			view.modeAssets.pageBricks,
			commit.fromSlotIndex,
		);
		view.brick.texture = pageBrickTexture(view.modeAssets.pageBricks, commit.toSlotIndex);
	}
	view.brickTransitionSurface.root.alpha = 1;
	view.brickTransitionSurface.root.visible = true;
	if (view.brickTransition) view.brickTransition.visible = true;
	view.brickTextureSlotIndex = commit.toSlotIndex;
	return commit;
}

export function sampleCellBrickTextureTransition(view: CellView, progress: number) {
	if (!hasPageBrickSurfaces(view)) {
		throw new Error("A Cell without page brick surfaces cannot sample a brick transition");
	}
	const clampedProgress = Math.max(0, Math.min(1, progress));
	if (view.brickTransitionSurface.kind === "foreground-blend") {
		view.surfaceRenderer!.sampleForegroundBlend(view.brickTransitionSurface, clampedProgress);
	} else {
		view.brickTransitionSurface.root.alpha = 1 - clampedProgress;
	}
	if (clampedProgress >= 1) {
		view.brickTransitionSurface.root.visible = false;
		view.brick.visible = true;
		if (view.brickTransition) view.brickTransition.visible = false;
	}
}
