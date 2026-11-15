import {
	Container,
	GlProgram,
	Mesh,
	PerspectiveMesh,
	Sprite,
	Texture,
	type WebGLRenderer,
} from "pixi.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { defaultPageMotionStrategy } from "../animation/pageMotionDefault";
import { gatherIconMotionStrategy } from "../animation/pageMotionGatherIcon";
import { louverMotionStrategy } from "../animation/pageMotionLouver";
import { rotateIconMotionStrategy } from "../animation/pageMotionRotateIcon";
import { cellCenter, createDesktopLayout, type LauncherGridMode } from "../layout/design";
import { PageMotionRenderer } from "./pageMotionRenderer";
import { createSpatialNode, type SpatialNode } from "./spatial";

function pageGeometry(mode: LauncherGridMode) {
	const layout = createDesktopLayout(mode);
	return {
		camera: layout.camera,
		viewport: layout.viewport,
		surface: layout.pageSurfaceBounds,
		slots: Array.from({ length: layout.mode.capacity }, (_, slotIndex) => ({
			slotIndex,
			row: Math.floor(slotIndex / layout.mode.columns),
			column: slotIndex % layout.mode.columns,
			center: cellCenter(layout, slotIndex),
			size: { width: layout.cellWidth, height: layout.cellHeight },
		})),
	};
}

const TEST_GEOMETRY = pageGeometry(9);
const SURFACE = TEST_GEOMETRY.surface;
const SURFACE_CENTER = {
	x: SURFACE.x + SURFACE.width / 2,
	y: SURFACE.y + SURFACE.height / 2,
} as const;
const SLOTS = TEST_GEOMETRY.slots;

function defaultFrame(pageCount: number, geometry = TEST_GEOMETRY) {
	const { surface } = geometry;
	return defaultPageMotionStrategy.sample({
		camera: geometry.camera,
		pageCount,
		anchorPageIndex: 0,
		pageOffset: 0,
		pageStride: 1080,
		gestureOrigin: SURFACE_CENTER,
		surface: {
			center: {
				x: surface.x + surface.width / 2,
				y: surface.y + surface.height / 2,
			},
			size: { width: surface.width, height: surface.height },
		},
		slots: [],
		appearance: {
			rotateIconBackgroundTone: 0.5,
			splitIconBackgroundTone: 0.7,
			gatherIconBackgroundTone: 0.7,
			rotatePageBackgroundTone: 0.6,
			louverBackgroundTone: 0.5,
		},
		horizontalSinkDepth: 0,
		timeline: { phase: "idle" },
	});
}

function projectiveTarget(
	pageCount: number,
	geometry = TEST_GEOMETRY,
	withBackdrop = false,
	designRasterScale = 1,
	rendererResolution = 1,
) {
	const pages = Array.from({ length: pageCount }, () => new Container());
	const boundaryEmptyPages = { before: new Container(), after: new Container() };
	const affinePages = pages.map((page) => {
		const root = new Container();
		root.addChild(page);
		return root;
	});
	const projectiveLayer = new Container();
	projectiveLayer.sortableChildren = true;
	projectiveLayer.visible = false;
	const surfaceShadowLayer = new Container();
	surfaceShadowLayer.sortableChildren = true;
	const auxiliaryBackgroundLayer = new Container();
	const background = new Sprite(Texture.WHITE);
	const spatialNodes = new Map<Container, SpatialNode>();
	const resolvePageFoldShadowTexture = vi.fn(() => Texture.WHITE);
	const resolvePageLouverShadowTexture = vi.fn(() => Texture.WHITE);
	const resolvePageRotateIconShadowTexture = vi.fn(() => Texture.WHITE);
	const resolvePageCellOuterShadow = vi.fn(() => ({
		texture: Texture.WHITE,
		size: { width: 468, height: 676 },
	}));
	const resolveProjectiveBackdropTexture = vi.fn(() => (withBackdrop ? Texture.WHITE : undefined));
	const setProjectiveCapture = vi.fn();
	const renderer = new PageMotionRenderer({
		viewport: geometry.viewport,
		designRasterScale,
		pages,
		boundaryEmptyPages,
		affinePages,
		projectiveLayer,
		surfaceShadowLayer,
		resolvePageFoldShadowTexture,
		resolvePageLouverShadowTexture,
		resolvePageRotateIconShadowTexture,
		resolvePageCellOuterShadow,
		rotateIconBodySource: boundaryEmptyPages.before,
		resolveProjectiveBackdropTexture,
		...(withBackdrop ? { projectiveBackdropCoverage: "cell-overlap-4" as const } : {}),
		setProjectiveCapture,
		auxiliaryBackgroundLayer,
		background,
		auxiliaryTextureUrls: { topEdge: "top-edge", bottomEdge: "bottom-edge" },
		surface: geometry.surface,
		slots: geometry.slots,
		spatialNodes,
	});
	const render = vi.fn();
	renderer.connect({ resolution: rendererResolution, render } as unknown as WebGLRenderer);
	return {
		pages,
		boundaryEmptyPages,
		affinePages,
		projectiveLayer,
		surfaceShadowLayer,
		auxiliaryBackgroundLayer,
		background,
		spatialNodes,
		resolvePageFoldShadowTexture,
		resolvePageLouverShadowTexture,
		resolvePageRotateIconShadowTexture,
		resolvePageCellOuterShadow,
		resolveProjectiveBackdropTexture,
		setProjectiveCapture,
		renderer,
		render,
	};
}

function pageCaptureRequests(target: ReturnType<typeof projectiveTarget>) {
	const sources = new Set<Container>([
		...target.pages,
		target.boundaryEmptyPages.before,
		target.boundaryEmptyPages.after,
	]);
	return target.render.mock.calls
		.map(([request]) => request)
		.filter(({ container }) => sources.has(container));
}

function slotMaskRequests(target: ReturnType<typeof projectiveTarget>) {
	const sources = new Set<Container>([
		...target.pages,
		target.boundaryEmptyPages.before,
		target.boundaryEmptyPages.after,
	]);
	return target.render.mock.calls
		.map(([request]) => request)
		.filter(({ container }) => !sources.has(container));
}

describe("page motion renderer", () => {
	beforeEach(() => {
		vi.stubGlobal("document", {
			createElement: () => ({ width: 0, height: 0, getContext: () => null }),
		});
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("applies a total affine frame and resets stale page presentation state", () => {
		const pages = [new Container(), new Container()];
		pages[0]!.visible = false;
		pages[0]!.alpha = 0.2;
		pages[0]!.rotation = 0.4;
		const spatialNodes = new Map<Container, SpatialNode>();
		const renderer = new PageMotionRenderer({
			viewport: TEST_GEOMETRY.viewport,
			designRasterScale: 1,
			pages,
			spatialNodes,
		});
		const frame = defaultFrame(pages.length);

		renderer.apply(frame);

		expect(pages[0]!.visible).toBe(true);
		expect(pages[0]!.alpha).toBe(1);
		expect(pages[0]!.rotation).toBe(0);
		expect(pages[0]!.position.x).toBe(540);
		expect(pages[1]!.position.x).toBe(1620);
		expect(spatialNodes.size).toBe(2);
	});

	it("switches one live page source between affine and projective presentation", () => {
		const target = projectiveTarget(1);
		const frame = defaultFrame(1);
		const pose = createSpatialNode({ x: SURFACE_CENTER.x, y: SURFACE_CENTER.y, z: 0 });
		pose.rotation.y = Math.PI / 4;
		try {
			target.renderer.apply({
				...frame,
				requirements: { ...frame.requirements, pageProjection: "projective" },
				pages: [{ ...frame.pages[0]!, pose }],
			});
			target.renderer.prepare();
			expect(target.setProjectiveCapture.mock.calls).toEqual([[true], [false]]);
			expect(target.resolvePageFoldShadowTexture).not.toHaveBeenCalled();

			expect(target.affinePages[0]!.visible).toBe(false);
			expect(target.projectiveLayer.visible).toBe(true);
			const firstVisibleMesh = target.projectiveLayer.children.find(
				(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && child.visible,
			);
			if (!firstVisibleMesh) throw new Error("Missing first projective page mesh");
			const firstGeometryDestroy = vi.spyOn(firstVisibleMesh.geometry, "destroy");
			expect(firstVisibleMesh.shader).toBeTruthy();
			expect(pageCaptureRequests(target)).toHaveLength(1);
			expect(slotMaskRequests(target)).toHaveLength(0);
			const capture = pageCaptureRequests(target)[0]!;
			expect(capture).toEqual(expect.objectContaining({ container: target.pages[0], clear: true }));
			expect(capture.transform.tx).toBeCloseTo(0);
			expect(capture.transform.ty).toBe(-120);

			target.renderer.apply(frame);
			expect(firstGeometryDestroy).toHaveBeenCalledWith(true);
			expect(target.affinePages[0]!.visible).toBe(true);
			expect(target.projectiveLayer.visible).toBe(false);
			expect(target.projectiveLayer.children).toHaveLength(0);

			target.renderer.apply({
				...frame,
				requirements: { ...frame.requirements, pageProjection: "projective" },
				pages: [{ ...frame.pages[0]!, pose }],
			});
			target.renderer.prepare();
			const secondVisibleMesh = target.projectiveLayer.children.find(
				(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && child.visible,
			);
			expect(secondVisibleMesh).toBeTruthy();
			expect(secondVisibleMesh).not.toBe(firstVisibleMesh);
			expect(secondVisibleMesh?.shader).toBeTruthy();
		} finally {
			target.renderer.destroy();
		}
	});

	it("keeps design-local projective captures at the fixed output scale instead of host DPR", () => {
		const target = projectiveTarget(1, TEST_GEOMETRY, false, 1, 2);
		const frame = defaultFrame(1);
		const pose = createSpatialNode({ x: SURFACE_CENTER.x, y: SURFACE_CENTER.y, z: 0 });
		pose.rotation.y = Math.PI / 4;
		try {
			target.renderer.apply({
				...frame,
				requirements: { ...frame.requirements, pageProjection: "projective" },
				pages: [{ ...frame.pages[0]!, pose }],
			});

			const mesh = target.projectiveLayer.children.find(
				(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && child.visible,
			);
			if (!mesh) throw new Error("Missing projective page mesh");
			expect(mesh.texture.source.resolution).toBe(1);
			expect(mesh.texture.source.resolution).not.toBe(2);
		} finally {
			target.renderer.destroy();
		}
	});

	it("restores semantic backdrops when a projective source capture throws", () => {
		const target = projectiveTarget(1);
		const frame = defaultFrame(1);
		target.renderer.apply({
			...frame,
			requirements: { ...frame.requirements, pageProjection: "projective" },
		});
		target.render.mockImplementation(({ container }) => {
			if (container === target.pages[0]) throw new Error("capture failed");
		});

		expect(() => target.renderer.prepare()).toThrow("capture failed");
		expect(target.setProjectiveCapture.mock.calls).toEqual([[true], [false]]);
	});

	it("allocates and captures only visible projective pages, then releases them in affine mode", () => {
		const target = projectiveTarget(3);
		const frame = defaultFrame(3);
		const projectiveFrame = (visibleIndices: readonly number[]) => ({
			...frame,
			requirements: {
				pageProjection: "projective" as const,
				slotProjection: "inherit-page" as const,
			},
			pages: frame.pages.map((page) => ({
				...page,
				visible: visibleIndices.includes(page.pageIndex),
			})),
		});

		target.renderer.apply(projectiveFrame([0, 1]));
		target.renderer.prepare();
		expect(pageCaptureRequests(target)).toHaveLength(2);
		expect(slotMaskRequests(target)).toHaveLength(0);
		expect(target.projectiveLayer.children).toHaveLength(20);

		target.render.mockClear();
		target.renderer.apply(projectiveFrame([1, 2]));
		target.renderer.prepare();
		expect(pageCaptureRequests(target)).toHaveLength(2);
		expect(slotMaskRequests(target)).toHaveLength(0);
		expect(target.projectiveLayer.children).toHaveLength(20);

		target.renderer.apply(frame);
		expect(target.projectiveLayer.children).toHaveLength(0);
	});

	it("prewarms stable slot surfaces without capturing inactive cached pages", () => {
		const target = projectiveTarget(2);
		const frame = defaultFrame(2);
		try {
			target.renderer.prewarm({ pageProjection: "affine", slotProjection: "projective" });
			expect(target.projectiveLayer.children).toHaveLength(20);
			expect(target.projectiveLayer.children.every(({ visible }) => !visible)).toBe(true);

			const slots = [0, 1].flatMap((pageIndex) =>
				SLOTS.map((slot) => ({
					pageIndex,
					source: "desktop-page" as const,
					slotIndex: slot.slotIndex,
					pose: createSpatialNode({ ...slot.center, z: 0 }),
					visible: pageIndex === 0,
					alpha: 1,
					renderOrder: pageIndex * SLOTS.length + slot.slotIndex,
				})),
			);
			target.renderer.apply({
				...frame,
				requirements: { pageProjection: "affine", slotProjection: "projective" },
				slots,
			});
			target.renderer.prepare();
			expect(pageCaptureRequests(target)).toHaveLength(1);

			target.renderer.apply(frame);
			expect(target.projectiveLayer.children).toHaveLength(20);
			expect(target.projectiveLayer.children.every(({ visible }) => !visible)).toBe(true);

			target.renderer.prewarm();
			expect(target.projectiveLayer.children).toHaveLength(0);
		} finally {
			target.renderer.destroy();
		}
	});

	it("rejects an outer-shadow prewarm without projective slot surfaces", () => {
		const target = projectiveTarget(1);
		try {
			expect(() =>
				target.renderer.prewarm({
					pageProjection: "affine",
					slotProjection: "inherit-page",
					slotOuterShadow: true,
				}),
			).toThrow(/requires projective slots/);
			expect(target.resolvePageCellOuterShadow).not.toHaveBeenCalled();
			expect(target.projectiveLayer.children).toHaveLength(0);
		} finally {
			target.renderer.destroy();
		}
	});

	it("captures the effect-owned empty source without adding a logical desktop page", () => {
		const target = projectiveTarget(2);
		const frame = defaultFrame(2);
		const boundaryPose = createSpatialNode({
			x: SURFACE_CENTER.x,
			y: SURFACE_CENTER.y,
			z: -100,
		});

		target.renderer.apply({
			...frame,
			requirements: { pageProjection: "projective", slotProjection: "inherit-page" },
			pages: [
				{ ...frame.pages[0]!, visible: false },
				frame.pages[1]!,
				{
					...frame.pages[1]!,
					pageIndex: 2,
					source: "boundary-empty",
					pose: boundaryPose,
				},
			],
		});
		target.renderer.prepare();

		expect(target.pages).toHaveLength(2);
		expect(pageCaptureRequests(target)).toHaveLength(2);
		expect(slotMaskRequests(target)).toHaveLength(0);
		expect(pageCaptureRequests(target).map(({ container }) => container)).toEqual(
			expect.arrayContaining([target.pages[1], target.boundaryEmptyPages.after]),
		);
	});

	it.each([9, 12, 16, 20] as const)(
		"renders a complete %i-slot mode frame from one page capture",
		(mode) => {
			const geometry = pageGeometry(mode);
			const target = projectiveTarget(1, geometry);
			const frame = defaultFrame(1, geometry);
			const slots = geometry.slots.map((slot) => ({
				pageIndex: 0,
				source: "desktop-page" as const,
				slotIndex: slot.slotIndex,
				pose: createSpatialNode({ ...slot.center, z: slot.slotIndex * 2 }),
				visible: true,
				alpha: 1,
				renderOrder: slot.slotIndex,
			}));

			target.renderer.apply({
				...frame,
				requirements: { pageProjection: "affine", slotProjection: "projective" },
				slots,
			});
			expect(target.resolvePageFoldShadowTexture).not.toHaveBeenCalled();
			target.renderer.prepare();

			expect(target.affinePages[0]!.visible).toBe(false);
			expect(target.projectiveLayer.children.filter((child) => child.visible)).toHaveLength(mode);
			expect(pageCaptureRequests(target)).toHaveLength(1);
			expect(slotMaskRequests(target)).toHaveLength(0);
		},
	);

	it("renders gather-icon color and outer shadows for the complete Cell grid", () => {
		const geometry = pageGeometry(9);
		const target = projectiveTarget(2, geometry);
		const frame = gatherIconMotionStrategy.sample({
			camera: geometry.camera,
			pageCount: 2,
			anchorPageIndex: 0,
			pageOffset: -540,
			pageStride: 1080,
			gestureOrigin: SURFACE_CENTER,
			surface: {
				center: {
					x: geometry.surface.x + geometry.surface.width / 2,
					y: geometry.surface.y + geometry.surface.height / 2,
				},
				size: { width: geometry.surface.width, height: geometry.surface.height },
			},
			slots: geometry.slots,
			appearance: {
				rotateIconBackgroundTone: 0.5,
				splitIconBackgroundTone: 0.7,
				gatherIconBackgroundTone: 0.7,
				rotatePageBackgroundTone: 0.6,
				louverBackgroundTone: 0.5,
			},
			horizontalSinkDepth: 0,
			timeline: { phase: "tracking" },
			effectState: { effectId: "gather-icon", pivotPage: 0 },
		});

		try {
			target.renderer.prewarm(gatherIconMotionStrategy.prewarmRequirements);
			target.renderer.apply({ ...frame, auxiliaries: [] });
			target.renderer.prepare();

			expect(target.resolvePageCellOuterShadow).toHaveBeenCalledOnce();
			const visibleMeshes = target.projectiveLayer.children.filter(
				(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && child.visible,
			);
			const visibleShadowRoots = target.projectiveLayer.children.filter(
				(child) =>
					child instanceof Container &&
					!(child instanceof PerspectiveMesh) &&
					child.visible &&
					child.children[0] instanceof Sprite,
			);
			expect(visibleMeshes).toHaveLength(18);
			expect(visibleShadowRoots).toHaveLength(18);
			const darkestMesh = visibleMeshes.find(({ zIndex }) => zIndex === 0)!;
			const darkestShader = darkestMesh.shader as unknown as {
				colorUniforms: { uniforms: { uColorMultiplier: number } };
			};
			expect(darkestShader.colorUniforms.uniforms.uColorMultiplier).toBeCloseTo(0.6);
			expect(visibleShadowRoots[0]!.alpha).toBe(1);
			const shadowSprite = visibleShadowRoots[0]!.children[0] as Sprite;
			expect(shadowSprite.width).toBe(468);
			expect(shadowSprite.height).toBe(676);
			const emptyCell = frame.slots.find(
				({ pageIndex, slotIndex }) => pageIndex === 0 && slotIndex === 1,
			)!;
			expect(emptyCell.visible).toBe(true);
			expect(emptyCell.outerShadow).toEqual({ alpha: 1 });
		} finally {
			target.renderer.destroy();
		}
	});

	it("captures both non-logical boundary sources for a single-page louver prism", () => {
		const geometry = pageGeometry(9);
		const target = projectiveTarget(1, geometry);
		const frame = louverMotionStrategy.sample({
			camera: geometry.camera,
			pageCount: 1,
			anchorPageIndex: 0,
			pageOffset: 0,
			pageStride: 1080,
			gestureOrigin: SURFACE_CENTER,
			surface: {
				center: {
					x: geometry.surface.x + geometry.surface.width / 2,
					y: geometry.surface.y + geometry.surface.height / 2,
				},
				size: { width: geometry.surface.width, height: geometry.surface.height },
			},
			slots: geometry.slots,
			appearance: {
				rotateIconBackgroundTone: 0.5,
				splitIconBackgroundTone: 0.7,
				gatherIconBackgroundTone: 0.7,
				rotatePageBackgroundTone: 0.6,
				louverBackgroundTone: 0.5,
			},
			horizontalSinkDepth: 0,
			timeline: { phase: "tracking" },
		});

		target.renderer.apply({ ...frame, auxiliaries: [] });
		target.renderer.prepare();

		expect(pageCaptureRequests(target).map(({ container }) => container)).toEqual(
			expect.arrayContaining([
				target.pages[0],
				target.boundaryEmptyPages.before,
				target.boundaryEmptyPages.after,
			]),
		);
		expect(pageCaptureRequests(target)).toHaveLength(3);
		expect(target.resolvePageLouverShadowTexture).toHaveBeenCalledOnce();
		expect(target.surfaceShadowLayer.children).toHaveLength(3);
		expect(target.surfaceShadowLayer.children.every(({ visible }) => visible)).toBe(true);
		const visibleFaces = target.projectiveLayer.children.filter(
			(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && child.visible,
		);
		expect(visibleFaces).toHaveLength(geometry.slots.length * 3);
		// Source: `PageScrollAnimationLouver.n()` installs the same model-space
		// `(0,0,-1)` directional light used by the rotated page batch. At least
		// the two side faces must therefore be darker than the front face.
		expect(
			visibleFaces.some((face) => {
				const brightness = face.geometry.getBuffer("aBrightness").data as Float32Array;
				return [...brightness].some((value) => value < 0.9);
			}),
		).toBe(true);
		expect(visibleFaces.every(({ state }) => state.depthTest === false)).toBe(true);

		const unlitFrame = defaultFrame(1, geometry);
		target.renderer.apply({
			...unlitFrame,
			requirements: { pageProjection: "affine", slotProjection: "projective" },
			slots: geometry.slots.map((slot) => ({
				pageIndex: 0,
				source: "desktop-page",
				slotIndex: slot.slotIndex,
				pose: createSpatialNode({ ...slot.center, z: 0 }),
				visible: true,
				alpha: 1,
				renderOrder: slot.slotIndex,
			})),
		});
		const unlitFaces = target.projectiveLayer.children.filter(
			(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && child.visible,
		);
		expect(unlitFaces).toHaveLength(geometry.slots.length);
		expect(
			unlitFaces.every((face) => {
				const brightness = face.geometry.getBuffer("aBrightness").data as Float32Array;
				return [...brightness].every((value) => value === 1);
			}),
		).toBe(true);

		target.renderer.apply(defaultFrame(1, geometry));
		expect(target.projectiveLayer.visible).toBe(false);
		expect(target.projectiveLayer.children.every(({ visible }) => !visible)).toBe(true);
		expect(target.surfaceShadowLayer.children.every(({ visible }) => !visible)).toBe(true);
	});

	it("owns and releases rotate-icon side bodies, silhouettes and body-local capture", () => {
		const geometry = pageGeometry(9);
		const target = projectiveTarget(2, geometry);
		const frame = rotateIconMotionStrategy.sample({
			camera: geometry.camera,
			pageCount: 2,
			anchorPageIndex: 0,
			pageOffset: -270,
			pageStride: 1080,
			gestureOrigin: geometry.slots[0]!.center,
			surface: {
				center: {
					x: geometry.surface.x + geometry.surface.width / 2,
					y: geometry.surface.y + geometry.surface.height / 2,
				},
				size: { width: geometry.surface.width, height: geometry.surface.height },
			},
			slots: geometry.slots,
			appearance: {
				rotateIconBackgroundTone: 0.5,
				splitIconBackgroundTone: 0.7,
				gatherIconBackgroundTone: 0.7,
				rotatePageBackgroundTone: 0.6,
				louverBackgroundTone: 0.5,
			},
			horizontalSinkDepth: 0,
			timeline: { phase: "tracking" },
		});

		target.renderer.apply({ ...frame, auxiliaries: [] });
		target.renderer.prepare();

		expect(target.resolvePageRotateIconShadowTexture).toHaveBeenCalledOnce();
		expect(target.setProjectiveCapture.mock.calls).toEqual([[true], [false]]);
		expect(pageCaptureRequests(target)).toHaveLength(2);
		expect(pageCaptureRequests(target).at(-1)?.container).toBe(target.boundaryEmptyPages.before);
		const bodyMeshes = target.projectiveLayer.children.filter(
			(child): child is Mesh =>
				child instanceof Mesh &&
				!(child instanceof PerspectiveMesh) &&
				child.geometry.attributes.aBrightness !== undefined,
		);
		const shadowMeshes = target.surfaceShadowLayer.children.filter(
			(child): child is Mesh =>
				child instanceof Mesh &&
				!(child instanceof PerspectiveMesh) &&
				child.geometry.attributes.aBrightness === undefined,
		);
		expect(
			target.projectiveLayer.children.filter(
				(child) =>
					child instanceof Mesh &&
					!(child instanceof PerspectiveMesh) &&
					child.geometry.attributes.aBrightness === undefined,
			),
		).toHaveLength(0);
		expect(bodyMeshes).toHaveLength(geometry.slots.length);
		expect(bodyMeshes.filter(({ visible }) => visible)).toHaveLength(geometry.slots.length - 1);
		expect(
			bodyMeshes.every(
				({ state }) => state.depthTest && state.depthMask && state.blendMode === "none",
			),
		).toBe(true);
		expect(
			bodyMeshes.every(({ geometry }) => {
				const depth = geometry.getBuffer("aClipDepth").data as Float32Array;
				return [...depth].every(Number.isFinite) && depth.some((value) => value !== 0);
			}),
		).toBe(true);
		const visibleCellPlanes = target.projectiveLayer.children.filter(
			(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && child.visible,
		);
		expect(visibleCellPlanes).toHaveLength(geometry.slots.length);
		expect(
			visibleCellPlanes.every(
				({ state }) => state.depthTest && state.depthMask && state.blendMode === "none",
			),
		).toBe(true);
		expect(
			visibleCellPlanes.every(({ geometry }) => {
				const depth = geometry.getBuffer("aClipDepth").data as Float32Array;
				return [...depth].every(Number.isFinite) && depth.some((value) => value !== 0);
			}),
		).toBe(true);
		expect(shadowMeshes).toHaveLength(geometry.slots.length);
		expect(shadowMeshes.every(({ visible }) => visible)).toBe(true);

		// The front/back source remains live, while the ordinary side material is
		// the stable vacancy-brick page and is captured only once per effect owner.
		target.render.mockClear();
		target.renderer.prepare();
		expect(pageCaptureRequests(target)).toHaveLength(1);
		expect(pageCaptureRequests(target)[0]?.container).toBe(target.pages[0]);

		target.renderer.apply(defaultFrame(2, geometry));
		expect(target.projectiveLayer.visible).toBe(false);
		expect(target.projectiveLayer.children).toHaveLength(0);
		expect(target.surfaceShadowLayer.children).toHaveLength(0);

		// Returning to affine releases the old texture. A later value-1 session
		// owns and captures a fresh static material exactly once.
		target.render.mockClear();
		target.renderer.apply({ ...frame, auxiliaries: [] });
		target.renderer.prepare();
		expect(
			pageCaptureRequests(target).filter(
				({ container }) => container === target.boundaryEmptyPages.before,
			),
		).toHaveLength(1);
	});

	it("borrows the semantic backdrop for rotate-icon sides without capturing a complete Cell", () => {
		const geometry = pageGeometry(9);
		const target = projectiveTarget(2, geometry, true);
		const frame = rotateIconMotionStrategy.sample({
			camera: geometry.camera,
			pageCount: 2,
			anchorPageIndex: 0,
			pageOffset: -270,
			pageStride: 1080,
			gestureOrigin: geometry.slots[0]!.center,
			surface: {
				center: {
					x: geometry.surface.x + geometry.surface.width / 2,
					y: geometry.surface.y + geometry.surface.height / 2,
				},
				size: { width: geometry.surface.width, height: geometry.surface.height },
			},
			slots: geometry.slots,
			appearance: {
				rotateIconBackgroundTone: 0.5,
				splitIconBackgroundTone: 0.7,
				gatherIconBackgroundTone: 0.7,
				rotatePageBackgroundTone: 0.6,
				louverBackgroundTone: 0.5,
			},
			horizontalSinkDepth: 0,
			timeline: { phase: "tracking" },
		});

		try {
			target.renderer.apply({ ...frame, auxiliaries: [] });
			target.renderer.prepare();

			expect(target.resolveProjectiveBackdropTexture).toHaveBeenCalled();
			expect(
				pageCaptureRequests(target).filter(
					({ container }) => container === target.boundaryEmptyPages.before,
				),
			).toHaveLength(0);
		} finally {
			target.renderer.destroy();
		}
	});

	it("allocates the slot mask only for a semantic projective backdrop", () => {
		const target = projectiveTarget(1, TEST_GEOMETRY, true);
		const frame = defaultFrame(1);
		try {
			target.renderer.apply({
				...frame,
				requirements: { ...frame.requirements, pageProjection: "projective" },
			});
			target.renderer.prepare();

			expect(target.resolveProjectiveBackdropTexture).toHaveBeenCalled();
			expect(pageCaptureRequests(target)).toHaveLength(1);
			expect(slotMaskRequests(target)).toHaveLength(1);
			const visibleMesh = target.projectiveLayer.children.find(
				(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && child.visible,
			);
			expect(visibleMesh?.shader).toBeTruthy();
		} finally {
			target.renderer.destroy();
		}
	});

	it("compiles semantic projective shaders before changing affine ownership", () => {
		const target = projectiveTarget(1, TEST_GEOMETRY, true);
		const frame = defaultFrame(1);
		const compile = vi.spyOn(GlProgram, "from").mockImplementationOnce(() => {
			throw new Error("shader compile failed");
		});
		try {
			expect(() =>
				target.renderer.apply({
					...frame,
					requirements: { ...frame.requirements, pageProjection: "projective" },
				}),
			).toThrow("shader compile failed");
			expect(target.affinePages[0]!.visible).toBe(true);
			expect(target.projectiveLayer.visible).toBe(false);
			expect(target.projectiveLayer.children).toHaveLength(0);

			target.renderer.apply({
				...frame,
				requirements: { ...frame.requirements, pageProjection: "projective" },
			});
			expect(target.affinePages[0]!.visible).toBe(false);
			expect(target.projectiveLayer.visible).toBe(true);
			expect(target.projectiveLayer.children.some((child) => child.visible)).toBe(true);
		} finally {
			compile.mockRestore();
			target.renderer.destroy();
		}
	});

	it("leaves an existing projective surface unchanged when a new shader fails to compile", () => {
		const geometry = pageGeometry(9);
		const target = projectiveTarget(1, geometry);
		const frame = defaultFrame(1, geometry);
		const projectivePageFrame = {
			...frame,
			requirements: { pageProjection: "projective", slotProjection: "inherit-page" } as const,
		};
		const projectiveSlotFrame = {
			...frame,
			requirements: { pageProjection: "affine", slotProjection: "projective" } as const,
			slots: geometry.slots.map((slot) => ({
				pageIndex: 0,
				source: "desktop-page" as const,
				slotIndex: slot.slotIndex,
				pose: createSpatialNode({ ...slot.center, z: 0 }),
				visible: true,
				alpha: 1,
				renderOrder: slot.slotIndex,
			})),
		};

		try {
			target.renderer.apply(projectivePageFrame);
			const pageMesh = target.projectiveLayer.children.find(
				(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && child.visible,
			);
			const slotMesh = target.projectiveLayer.children.find(
				(child): child is PerspectiveMesh => child instanceof PerspectiveMesh && !child.visible,
			);
			if (!pageMesh || !slotMesh) throw new Error("Missing reusable projective surfaces");
			const initialBufferCount = slotMesh.geometry.buffers.length;
			expect(slotMesh.geometry.attributes.aBrightness).toBeUndefined();

			const compile = vi.spyOn(GlProgram, "from").mockImplementationOnce(() => {
				throw new Error("slot shader compile failed");
			});
			try {
				expect(() => target.renderer.apply(projectiveSlotFrame)).toThrow(
					"slot shader compile failed",
				);
			} finally {
				compile.mockRestore();
			}

			expect(target.projectiveLayer.visible).toBe(true);
			expect(pageMesh.visible).toBe(true);
			expect(slotMesh.geometry.attributes.aBrightness).toBeUndefined();
			expect(slotMesh.geometry.buffers).toHaveLength(initialBufferCount);

			target.renderer.apply(projectiveSlotFrame);
			expect(slotMesh.geometry.attributes.aBrightness).toBeDefined();
			expect(slotMesh.geometry.buffers).toHaveLength(initialBufferCount + 1);
			expect(target.projectiveLayer.children.filter(({ visible }) => visible)).toHaveLength(9);
		} finally {
			target.renderer.destroy();
		}
	});

	it("rolls back every resource allocated by a failed projective preflight", () => {
		const geometry = pageGeometry(9);
		const target = projectiveTarget(1, geometry);
		const frame = louverMotionStrategy.sample({
			camera: geometry.camera,
			pageCount: 1,
			anchorPageIndex: 0,
			pageOffset: -270,
			pageStride: 1080,
			gestureOrigin: SURFACE_CENTER,
			surface: {
				center: {
					x: geometry.surface.x + geometry.surface.width / 2,
					y: geometry.surface.y + geometry.surface.height / 2,
				},
				size: { width: geometry.surface.width, height: geometry.surface.height },
			},
			slots: geometry.slots,
			appearance: {
				rotateIconBackgroundTone: 0.5,
				splitIconBackgroundTone: 0.7,
				gatherIconBackgroundTone: 0.7,
				rotatePageBackgroundTone: 0.6,
				louverBackgroundTone: 0.5,
			},
			horizontalSinkDepth: 0,
			timeline: { phase: "tracking" },
		});
		const textureFrom = vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);
		const compile = vi.spyOn(GlProgram, "from").mockImplementationOnce(() => {
			throw new Error("shader compile failed");
		});

		try {
			expect(() =>
				target.renderer.apply({
					...frame,
					auxiliaries: [{ kind: "page-edge-shadows", alpha: 1 }],
				}),
			).toThrow("shader compile failed");
			expect(target.affinePages[0]!.visible).toBe(true);
			expect(target.projectiveLayer.visible).toBe(false);
			expect(target.projectiveLayer.children).toHaveLength(0);
			expect(target.surfaceShadowLayer.children).toHaveLength(0);
			expect(target.auxiliaryBackgroundLayer.children).toHaveLength(0);

			target.renderer.apply({ ...frame, auxiliaries: [] });
			expect(target.projectiveLayer.visible).toBe(true);
			expect(target.projectiveLayer.children.some((child) => child.visible)).toBe(true);
		} finally {
			compile.mockRestore();
			textureFrom.mockRestore();
			target.renderer.destroy();
		}
	});

	it("renders one original negative-Z fold shadow behind both projective pages", () => {
		const target = projectiveTarget(2);
		const frame = defaultFrame(2);
		const firstPose = createSpatialNode({ x: 270, y: SURFACE_CENTER.y, z: -100 });
		firstPose.rotation.y = -Math.PI / 4;
		const secondPose = createSpatialNode({ x: 810, y: SURFACE_CENTER.y, z: -100 });
		secondPose.rotation.y = Math.PI / 4;

		target.renderer.apply({
			...frame,
			requirements: { pageProjection: "projective", slotProjection: "inherit-page" },
			pages: [
				{ ...frame.pages[0]!, pose: firstPose, renderOrder: 12 },
				{ ...frame.pages[1]!, pose: secondPose, renderOrder: 18 },
			],
			surfaceShadow: { kind: "rotate-page-fold", pageIndices: [0, 1] },
		});
		expect(target.resolvePageFoldShadowTexture).toHaveBeenCalledOnce();

		const visiblePages = target.projectiveLayer.children.filter((child) => child.visible);
		const visibleShadows = target.surfaceShadowLayer.children.filter((child) => child.visible);
		expect(visiblePages).toHaveLength(2);
		expect(visiblePages.map(({ zIndex }) => zIndex).sort((a, b) => a - b)).toEqual([12, 18]);
		expect(visiblePages.every((child) => child instanceof PerspectiveMesh)).toBe(true);
		expect(visibleShadows).toHaveLength(1);
		expect(visibleShadows[0]!.zIndex).toBe(11.5);
	});

	it("preflights fold resources before changing the live affine presentation", () => {
		const pages = [new Container(), new Container()];
		const affinePages = pages.map((page) => {
			const root = new Container();
			root.addChild(page);
			return root;
		});
		const projectiveLayer = new Container();
		projectiveLayer.visible = false;
		const spatialNodes = new Map<Container, SpatialNode>();
		const renderer = new PageMotionRenderer({
			viewport: TEST_GEOMETRY.viewport,
			designRasterScale: 1,
			pages,
			affinePages,
			projectiveLayer,
			surface: SURFACE,
			slots: SLOTS,
			spatialNodes,
		});
		renderer.connect({ resolution: 1, render: vi.fn() } as unknown as WebGLRenderer);
		const frame = defaultFrame(2);

		expect(() =>
			renderer.apply({
				...frame,
				requirements: { pageProjection: "projective", slotProjection: "inherit-page" },
				surfaceShadow: { kind: "rotate-page-fold", pageIndices: [0, 1] },
			}),
		).toThrow(/Fold shadow renderer is not connected/);
		expect(affinePages.every(({ visible }) => visible)).toBe(true);
		expect(projectiveLayer.visible).toBe(false);
		expect(projectiveLayer.children).toHaveLength(0);
		expect(spatialNodes.size).toBe(0);
	});

	it("rejects page overflow without projective presentation before changing the live scene", () => {
		const target = projectiveTarget(1);
		const frame = defaultFrame(1);

		expect(() =>
			target.renderer.apply({
				...frame,
				requirements: { ...frame.requirements, pageOverflow: "over-chrome" },
			}),
		).toThrow("Page overflow requires projective page or slot presentation");
		expect(target.affinePages[0]!.visible).toBe(true);
		expect(target.projectiveLayer.visible).toBe(false);
		expect(target.projectiveLayer.children).toHaveLength(0);
		expect(target.surfaceShadowLayer.children).toHaveLength(0);
	});
});
