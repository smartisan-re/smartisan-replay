import type { Container, RenderTexture, Sprite, Texture, WebGLRenderer } from "pixi.js";
import type {
	PageMotionFrame,
	PageMotionPageFrame,
	PageMotionRenderRequirements,
} from "../animation/pageMotion";
import type { LauncherViewportSize } from "../layout/design";
import type { ThemeSurfaceCoverage } from "../theme/contract";
import { PageCellOuterShadowRenderer, type PageCellOuterShadowAsset } from "./pageCellOuterShadow";
import { PageFoldShadowRenderer } from "./pageFoldShadow";
import { PageLouverShadowRenderer } from "./pageLouverShadow";
import {
	PageMotionAuxiliaryRenderer,
	type PageMotionAuxiliaryTarget,
} from "./pageMotionAuxiliaryRenderer";
import {
	PageRotateIconSurfaceRenderer,
	type PageRotateIconBodyTextureSource,
} from "./pageRotateIconSurface";
import {
	createProjectiveSlotMask,
	ProjectivePageSurface,
	type ProjectiveSurfaceBounds,
} from "./projectiveSurface";
import { applySpatialNode, type SpatialNode } from "./spatial";

export interface PageMotionRenderTarget {
	/** Resolved device-profile design viewport used by screen-space shader sampling. */
	viewport: Readonly<LauncherViewportSize>;
	/** Output samples per design pixel; independent from host/CSS renderer density. */
	designRasterScale: number;
	/** Stable source trees. Page cells and vacancies remain parented here. */
	pages: readonly Container[];
	/** Two non-logical empty sources matching Louver's original L/M boundary pages. */
	boundaryEmptyPages?: Readonly<{ before: Container; after: Container }>;
	/** Affine presentation wrappers. Defaults to `pages` for isolated consumers. */
	affinePages?: readonly Container[];
	projectiveLayer?: Container;
	/** Negative-Z effect shadows, composited below z=0 Launcher chrome. */
	surfaceShadowLayer?: Container;
	/** Resolved lazily after LauncherScene has completed its Assets.load boundary. */
	resolvePageFoldShadowTexture?: () => Texture;
	resolvePageLouverShadowTexture?: () => Texture;
	resolvePageRotateIconShadowTexture?: () => Texture;
	resolvePageCellOuterShadow?: () => Readonly<PageCellOuterShadowAsset> | undefined;
	/** Stable complete-brick source used by value 1's non-backdrop side bodies. */
	rotateIconBodySource?: Container;
	resolveProjectiveBackdropTexture?: () => Texture | undefined;
	projectiveBackdropCoverage?: ThemeSurfaceCoverage;
	setProjectiveCapture?: (active: boolean) => void;
	auxiliaryBackgroundLayer?: Container;
	background?: Sprite;
	resolveBackgroundBaseTint?: () => number;
	auxiliaryTextureUrls?: PageMotionAuxiliaryTarget["textureUrls"];
	surface?: Readonly<ProjectiveSurfaceBounds>;
	slots?: readonly import("../animation/pageMotion").PageMotionSlot[];
	spatialNodes: Map<Container, SpatialNode>;
}

interface PageMotionPreflightSnapshot {
	projectiveSources: ReadonlySet<Container>;
	projectiveMask: RenderTexture | undefined;
	auxiliaryRenderer: PageMotionAuxiliaryRenderer | undefined;
	foldShadowRenderer: PageFoldShadowRenderer | undefined;
	louverShadowRenderer: PageLouverShadowRenderer | undefined;
	rotateIconSurfaceRenderer: PageRotateIconSurfaceRenderer | undefined;
	cellOuterShadowRenderer: PageCellOuterShadowRenderer | undefined;
}

/**
 * Owns the mutually exclusive affine and captured projective presentation
 * paths. Effect strategies only emit world-space frames and never own GPU
 * resources or duplicate the live page source tree.
 */
export class PageMotionRenderer {
	private readonly target: Readonly<PageMotionRenderTarget>;
	private readonly projectiveSurfaces = new Map<Container, ProjectivePageSurface>();
	private readonly retainedProjectiveSources = new Set<Container>();
	private activeProjectiveSourceSet = new Set<Container>();
	private projectiveMask: RenderTexture | undefined;
	private auxiliaryRenderer: PageMotionAuxiliaryRenderer | undefined;
	private foldShadowRenderer: PageFoldShadowRenderer | undefined;
	private louverShadowRenderer: PageLouverShadowRenderer | undefined;
	private rotateIconSurfaceRenderer: PageRotateIconSurfaceRenderer | undefined;
	private cellOuterShadowRenderer: PageCellOuterShadowRenderer | undefined;
	private renderer: WebGLRenderer | undefined;
	private projectiveActive = false;

	constructor(target: Readonly<PageMotionRenderTarget>) {
		if (!Number.isFinite(target.designRasterScale) || target.designRasterScale <= 0) {
			throw new RangeError("Page motion design raster scale must be positive");
		}
		if (target.affinePages && target.affinePages.length !== target.pages.length) {
			throw new RangeError("Page motion requires one affine wrapper per page");
		}
		if (
			target.boundaryEmptyPages &&
			target.boundaryEmptyPages.before === target.boundaryEmptyPages.after
		) {
			throw new RangeError("Boundary pages require independent render sources");
		}
		this.target = target;
	}

	connect(renderer: WebGLRenderer) {
		this.renderer = renderer;
	}

	/**
	 * Prepares a strategy's stable desktop-page surfaces away from its first
	 * active gesture frame. Retention is scene-local and refreshed whenever the
	 * rendered page set or selected strategy changes.
	 */
	prewarm(requirements?: Readonly<PageMotionRenderRequirements>) {
		const previousRetainedSources = new Set(this.retainedProjectiveSources);
		this.retainedProjectiveSources.clear();
		const projectivePages = requirements?.pageProjection === "projective";
		const projectiveSlots = requirements?.slotProjection === "projective";
		const slotOuterShadow = requirements?.slotOuterShadow === true;
		if (slotOuterShadow && !projectiveSlots) {
			throw new RangeError("Page slot outer-shadow prewarm requires projective slots");
		}
		if (!projectivePages && !projectiveSlots) {
			this.releaseInactiveProjectiveSurfaces(this.activeProjectiveSourceSet);
			this.cellOuterShadowRenderer?.destroy();
			this.cellOuterShadowRenderer = undefined;
			return;
		}

		const sources = new Set(this.target.pages);
		const snapshot = this.capturePreflightSnapshot();
		try {
			this.ensureProjectiveBackend(sources);
			for (const source of sources) {
				const surface = this.projectiveSurfaces.get(source)!;
				if (projectivePages) surface.preflightPage();
				if (projectiveSlots) {
					for (const slot of this.target.slots ?? []) surface.preflightSlot(slot.slotIndex);
				}
			}
			if (slotOuterShadow) {
				this.ensureCellOuterShadowRenderer().preflight(
					this.target.pages.length * (this.target.slots?.length ?? 0),
				);
			}
			for (const source of sources) this.retainedProjectiveSources.add(source);
		} catch (error) {
			this.rollbackPreflight(snapshot);
			for (const source of previousRetainedSources) {
				this.retainedProjectiveSources.add(source);
			}
			throw error;
		}
		if (!slotOuterShadow && this.cellOuterShadowRenderer) {
			this.cellOuterShadowRenderer.destroy();
			this.cellOuterShadowRenderer = undefined;
		}
		this.releaseInactiveProjectiveSurfaces(this.activeProjectiveSourceSet);
	}

	apply(frame: Readonly<PageMotionFrame>) {
		this.validateRenderRequirements(frame);

		const usesSlotSurfaces = frame.requirements.slotProjection === "projective";
		const usesProjectivePages = frame.requirements.pageProjection === "projective";
		const nextProjectiveActive = usesSlotSurfaces || usesProjectivePages;
		const activeSources = this.activeProjectiveSources(
			frame,
			usesProjectivePages,
			usesSlotSurfaces,
		);
		this.preflight(frame, activeSources, nextProjectiveActive);

		this.projectiveActive = nextProjectiveActive;
		this.activeProjectiveSourceSet = new Set(activeSources);
		this.releaseInactiveProjectiveSurfaces(activeSources);
		if (this.target.projectiveLayer) {
			this.target.projectiveLayer.visible = this.projectiveActive;
		}

		for (const pageFrame of frame.pages) {
			const source = this.pageSource(pageFrame);
			const affinePage =
				pageFrame.source === "desktop-page" ? this.affinePages()[pageFrame.pageIndex] : undefined;
			if (pageFrame.source === "desktop-page") {
				this.target.spatialNodes.set(source, pageFrame.pose);
			}
			if (this.projectiveActive) {
				if (affinePage) affinePage.visible = false;
				const surface = this.projectiveSurfaces.get(source);
				if (!surface) continue;
				if (!usesSlotSurfaces) surface.presentPage(pageFrame, frame.camera);
				continue;
			}
			if (!affinePage) {
				throw new Error("Boundary empty pages require projective presentation");
			}
			affinePage.visible = pageFrame.visible;
			affinePage.alpha = pageFrame.alpha;
			affinePage.zIndex = pageFrame.renderOrder;
			applySpatialNode(affinePage, pageFrame.pose, frame.camera);
		}

		if (usesSlotSurfaces) {
			// A complete slot-body frame declares one physical Cell assembly: the
			// captured front/back planes and four-sided bodies must share the real
			// depth buffer. Other slot effects retain their existing painter path.
			const depthComposition = frame.slotBodies.length > 0;
			for (const surface of this.projectiveSurfaces.values()) surface.hide();
			for (const slotFrame of frame.slots) {
				if (!slotFrame.visible || slotFrame.alpha <= 0) continue;
				const source = this.slotSource(slotFrame);
				this.projectiveSurfaces
					.get(source)!
					.presentSlot(slotFrame.slotIndex, slotFrame, frame.camera, depthComposition);
			}
		}
		if (frame.requirements.slotOuterShadow) {
			this.ensureCellOuterShadowRenderer().present(frame.slots, frame.camera);
		} else {
			this.cellOuterShadowRenderer?.hide();
		}
		if (frame.slotBodies.length > 0) {
			this.ensureRotateIconSurfaceRenderer().present(frame.slotBodies, frame.camera);
		} else if (this.rotateIconSurfaceRenderer) {
			this.rotateIconSurfaceRenderer.destroy();
			this.rotateIconSurfaceRenderer = undefined;
		}
		if (frame.surfaceShadow) {
			const surface = this.target.surface;
			if (!this.projectiveActive || !surface) {
				throw new Error("Page surface shadow requires an active projective renderer");
			}
			if (frame.surfaceShadow.kind === "rotate-page-fold") {
				this.louverShadowRenderer?.hide();
				this.ensureFoldShadowRenderer().present(
					frame.surfaceShadow,
					frame.pages,
					{ width: surface.width, height: surface.height },
					frame.camera,
				);
			} else {
				this.foldShadowRenderer?.hide();
				this.ensureLouverShadowRenderer().present(frame.surfaceShadow, frame.camera);
			}
		} else {
			this.foldShadowRenderer?.hide();
			this.louverShadowRenderer?.hide();
		}
		if (frame.auxiliaries.length > 0 || this.auxiliaryRenderer) {
			this.ensureAuxiliaryRenderer().apply(frame.auxiliaries);
		}
	}

	prepare() {
		if (!this.projectiveActive) return;
		const renderer = this.renderer;
		if (!renderer) throw new Error("Projective page renderer is not connected");
		this.target.setProjectiveCapture?.(true);
		try {
			for (const source of this.activeProjectiveSourceSet) {
				this.projectiveSurfaces.get(source)!.capture(renderer);
			}
		} finally {
			this.target.setProjectiveCapture?.(false);
		}
		// Ordinary value-1 Cells capture their resolved static material here.
		// Gaussian/backdrop Cells borrow the scene-level output directly instead.
		this.rotateIconSurfaceRenderer?.capture(renderer);
	}

	destroy() {
		for (const surface of this.projectiveSurfaces.values()) surface.destroy();
		this.projectiveSurfaces.clear();
		this.retainedProjectiveSources.clear();
		this.activeProjectiveSourceSet.clear();
		this.projectiveMask?.destroy(true);
		this.projectiveMask = undefined;
		this.auxiliaryRenderer?.destroy();
		this.auxiliaryRenderer = undefined;
		this.foldShadowRenderer?.destroy();
		this.foldShadowRenderer = undefined;
		this.louverShadowRenderer?.destroy();
		this.louverShadowRenderer = undefined;
		this.rotateIconSurfaceRenderer?.destroy();
		this.rotateIconSurfaceRenderer = undefined;
		this.cellOuterShadowRenderer?.destroy();
		this.cellOuterShadowRenderer = undefined;
		this.target.spatialNodes.clear();
		this.renderer = undefined;
		this.projectiveActive = false;
	}

	private affinePages() {
		return this.target.affinePages ?? this.target.pages;
	}

	private validateRenderRequirements(frame: Readonly<PageMotionFrame>) {
		const { pageOverflow, pageProjection, slotProjection } = frame.requirements;
		if (
			pageOverflow === "over-chrome" &&
			pageProjection !== "projective" &&
			slotProjection !== "projective"
		) {
			throw new RangeError("Page overflow requires projective page or slot presentation");
		}
	}

	private activeProjectiveSources(
		frame: Readonly<PageMotionFrame>,
		usesProjectivePages: boolean,
		usesSlotSurfaces: boolean,
	) {
		const active = new Set<Container>();
		if (usesProjectivePages) {
			for (const pageFrame of frame.pages) {
				if (!pageFrame.visible || pageFrame.alpha <= 0) continue;
				active.add(this.pageSource(pageFrame));
			}
		}
		if (usesSlotSurfaces) {
			for (const slotFrame of frame.slots) {
				if (!slotFrame.visible || slotFrame.alpha <= 0) continue;
				active.add(this.slotSource(slotFrame));
			}
		}
		return active;
	}

	private preflight(
		frame: Readonly<PageMotionFrame>,
		activeSources: ReadonlySet<Container>,
		projectiveActive: boolean,
	) {
		const snapshot = this.capturePreflightSnapshot();
		try {
			if (frame.surfaceShadow) {
				const surface = this.target.surface;
				if (!projectiveActive || !surface) {
					throw new Error("Page surface shadow requires an active projective renderer");
				}
				if (frame.surfaceShadow.kind === "rotate-page-fold") {
					const [firstIndex, secondIndex] = frame.surfaceShadow.pageIndices;
					const first = frame.pages.find(({ pageIndex }) => pageIndex === firstIndex);
					const second = frame.pages.find(({ pageIndex }) => pageIndex === secondIndex);
					if (firstIndex === secondIndex || !first?.visible || !second?.visible) {
						throw new RangeError("Fold shadow requires two visible page frames");
					}
					this.ensureFoldShadowRenderer();
				} else {
					if (frame.requirements.slotProjection !== "projective") {
						throw new RangeError("Louver shadow requires projective slot presentation");
					}
					this.ensureLouverShadowRenderer().preflight(frame.surfaceShadow);
				}
			}
			if (frame.auxiliaries.length > 0) this.ensureAuxiliaryRenderer();
			if (frame.slotBodies.length > 0) {
				this.ensureRotateIconSurfaceRenderer().preflight(frame.slotBodies);
			}
			if (frame.requirements.slotOuterShadow) {
				this.ensureCellOuterShadowRenderer().preflight(
					frame.slots.filter(({ outerShadow }) => outerShadow !== undefined).length,
				);
			}
			if (!projectiveActive) return;
			this.ensureProjectiveBackend(activeSources);
			if (frame.requirements.pageProjection === "projective") {
				for (const pageFrame of frame.pages) {
					if (!pageFrame.visible || pageFrame.alpha <= 0) continue;
					this.projectiveSurfaces.get(this.pageSource(pageFrame))!.preflightPage();
				}
			}
			if (frame.requirements.slotProjection === "projective") {
				for (const slotFrame of frame.slots) {
					if (!slotFrame.visible || slotFrame.alpha <= 0) continue;
					this.projectiveSurfaces
						.get(this.slotSource(slotFrame))!
						.preflightSlot(slotFrame.slotIndex);
				}
			}
		} catch (error) {
			this.rollbackPreflight(snapshot);
			throw error;
		}
	}

	private capturePreflightSnapshot(): PageMotionPreflightSnapshot {
		return {
			projectiveSources: new Set(this.projectiveSurfaces.keys()),
			projectiveMask: this.projectiveMask,
			auxiliaryRenderer: this.auxiliaryRenderer,
			foldShadowRenderer: this.foldShadowRenderer,
			louverShadowRenderer: this.louverShadowRenderer,
			rotateIconSurfaceRenderer: this.rotateIconSurfaceRenderer,
			cellOuterShadowRenderer: this.cellOuterShadowRenderer,
		};
	}

	private rollbackPreflight(snapshot: Readonly<PageMotionPreflightSnapshot>) {
		for (const [source, surface] of this.projectiveSurfaces) {
			if (snapshot.projectiveSources.has(source)) continue;
			surface.destroy();
			this.projectiveSurfaces.delete(source);
		}
		if (this.projectiveMask !== snapshot.projectiveMask) {
			this.projectiveMask?.destroy(true);
			this.projectiveMask = snapshot.projectiveMask;
		}
		if (this.auxiliaryRenderer !== snapshot.auxiliaryRenderer) {
			this.auxiliaryRenderer?.destroy();
			this.auxiliaryRenderer = snapshot.auxiliaryRenderer;
		}
		if (this.foldShadowRenderer !== snapshot.foldShadowRenderer) {
			this.foldShadowRenderer?.destroy();
			this.foldShadowRenderer = snapshot.foldShadowRenderer;
		}
		if (this.louverShadowRenderer !== snapshot.louverShadowRenderer) {
			this.louverShadowRenderer?.destroy();
			this.louverShadowRenderer = snapshot.louverShadowRenderer;
		}
		if (this.rotateIconSurfaceRenderer !== snapshot.rotateIconSurfaceRenderer) {
			this.rotateIconSurfaceRenderer?.destroy();
			this.rotateIconSurfaceRenderer = snapshot.rotateIconSurfaceRenderer;
		}
		if (this.cellOuterShadowRenderer !== snapshot.cellOuterShadowRenderer) {
			this.cellOuterShadowRenderer?.destroy();
			this.cellOuterShadowRenderer = snapshot.cellOuterShadowRenderer;
		}
	}

	private ensureProjectiveBackend(activeSources: ReadonlySet<Container>) {
		const renderer = this.renderer;
		const layer = this.target.projectiveLayer;
		const bounds = this.target.surface;
		const slots = this.target.slots;
		if (!renderer || !layer || !bounds || !slots) {
			throw new Error("Projective page renderer is not connected to complete render targets");
		}
		const backdropTexture = this.resolveProjectiveBackdropTexture();
		if (backdropTexture) {
			const coverage = this.target.projectiveBackdropCoverage!;
			this.projectiveMask ??= createProjectiveSlotMask(
				renderer,
				bounds,
				slots,
				coverage,
				this.target.designRasterScale,
			);
		}
		for (const page of activeSources) {
			if (this.projectiveSurfaces.has(page)) continue;
			this.projectiveSurfaces.set(
				page,
				new ProjectivePageSurface(
					page,
					layer,
					bounds,
					slots,
					renderer,
					this.target.designRasterScale,
					this.projectiveMask,
					backdropTexture,
					this.target.viewport,
				),
			);
		}
	}

	private pageSource(pageFrame: Readonly<PageMotionPageFrame>) {
		return pageFrame.source === "boundary-empty"
			? this.boundarySource(pageFrame.pageIndex)
			: this.target.pages[pageFrame.pageIndex]!;
	}

	private slotSource(slotFrame: Readonly<import("../animation/pageMotion").PageMotionSlotFrame>) {
		return slotFrame.source === "boundary-empty"
			? this.boundarySource(slotFrame.pageIndex)
			: this.target.pages[slotFrame.pageIndex]!;
	}

	private boundarySource(pageIndex: number) {
		const boundaries = this.target.boundaryEmptyPages!;
		return pageIndex === -1 ? boundaries.before : boundaries.after;
	}

	private ensureFoldShadowRenderer() {
		if (this.foldShadowRenderer) return this.foldShadowRenderer;
		const texture = this.target.resolvePageFoldShadowTexture?.();
		const layer = this.target.surfaceShadowLayer;
		if (!texture || !layer) {
			throw new Error("Fold shadow renderer is not connected to complete targets");
		}
		this.foldShadowRenderer = new PageFoldShadowRenderer(texture, layer);
		return this.foldShadowRenderer;
	}

	private ensureLouverShadowRenderer() {
		if (this.louverShadowRenderer) return this.louverShadowRenderer;
		const texture = this.target.resolvePageLouverShadowTexture?.();
		const layer = this.target.surfaceShadowLayer;
		const surface = this.target.surface;
		const slots = this.target.slots;
		if (!texture || !layer || !surface || !slots) {
			throw new Error("Louver shadow renderer is not connected to complete targets");
		}
		this.louverShadowRenderer = new PageLouverShadowRenderer(texture, layer, surface, slots);
		return this.louverShadowRenderer;
	}

	private ensureRotateIconSurfaceRenderer() {
		if (this.rotateIconSurfaceRenderer) return this.rotateIconSurfaceRenderer;
		const source = this.target.rotateIconBodySource;
		const bodyLayer = this.target.projectiveLayer;
		const shadowLayer = this.target.surfaceShadowLayer;
		const bounds = this.target.surface;
		const slots = this.target.slots;
		const renderer = this.renderer;
		const shadowTexture = this.target.resolvePageRotateIconShadowTexture?.();
		if (!source || !bodyLayer || !shadowLayer || !bounds || !slots || !renderer || !shadowTexture) {
			throw new Error("Rotate-icon surface renderer is not connected to complete targets");
		}
		const backdropTexture = this.resolveProjectiveBackdropTexture();
		const bodyTextureSource: PageRotateIconBodyTextureSource = backdropTexture
			? { kind: "screen-backdrop", texture: backdropTexture }
			: { kind: "cell-capture", source };
		this.rotateIconSurfaceRenderer = new PageRotateIconSurfaceRenderer(
			bodyTextureSource,
			bodyLayer,
			shadowLayer,
			bounds,
			slots,
			shadowTexture,
			this.target.designRasterScale,
			this.target.viewport,
		);
		return this.rotateIconSurfaceRenderer;
	}

	private ensureCellOuterShadowRenderer() {
		if (this.cellOuterShadowRenderer) return this.cellOuterShadowRenderer;
		const asset = this.target.resolvePageCellOuterShadow?.();
		const layer = this.target.projectiveLayer;
		if (!asset || !layer) {
			throw new Error("Page Cell outer-shadow renderer is not connected to complete targets");
		}
		this.cellOuterShadowRenderer = new PageCellOuterShadowRenderer(asset, layer);
		return this.cellOuterShadowRenderer;
	}

	private resolveProjectiveBackdropTexture() {
		const texture = this.target.resolveProjectiveBackdropTexture?.();
		const coverage = this.target.projectiveBackdropCoverage;
		if (texture && !coverage) {
			throw new Error("Projective backdrop texture requires a coverage policy");
		}
		if (!texture && coverage) {
			throw new Error("Projective backdrop coverage requires a resolved texture");
		}
		return texture;
	}

	private ensureAuxiliaryRenderer() {
		if (this.auxiliaryRenderer) return this.auxiliaryRenderer;
		const background = this.target.background;
		const backgroundLayer = this.target.auxiliaryBackgroundLayer;
		const surfaceLayer = this.target.projectiveLayer;
		const surface = this.target.surface;
		const textureUrls = this.target.auxiliaryTextureUrls;
		if (!background || !backgroundLayer || !surfaceLayer || !surface || !textureUrls) {
			throw new Error("Page motion auxiliary renderer is not connected to complete targets");
		}
		this.auxiliaryRenderer = new PageMotionAuxiliaryRenderer({
			background,
			resolveBackgroundBaseTint: this.target.resolveBackgroundBaseTint,
			backgroundLayer,
			surfaceLayer,
			surface,
			textureUrls,
		});
		return this.auxiliaryRenderer;
	}

	private releaseInactiveProjectiveSurfaces(activePages: ReadonlySet<Container>) {
		for (const [page, surface] of this.projectiveSurfaces) {
			if (activePages.has(page)) continue;
			if (this.retainedProjectiveSources.has(page)) {
				surface.hide();
				continue;
			}
			surface.destroy();
			this.projectiveSurfaces.delete(page);
		}
		if (this.projectiveSurfaces.size === 0) {
			this.projectiveMask?.destroy(true);
			this.projectiveMask = undefined;
		}
	}
}
