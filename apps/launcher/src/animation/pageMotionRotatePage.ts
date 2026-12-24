import { createSpatialNode } from "../layout/spatial";
import { PAGE_EFFECT_CATALOG } from "./pageEffectCatalog";
import type { PageMotionContext, PageMotionPageFrame, PageMotionStrategy } from "./pageMotion";
import { defaultPageMotionStrategy } from "./pageMotionDefault";

const HALF_TURN = Math.PI / 2;
// Source: LauncherSmartisanNew `PageScrollAnimationRotatePage.u()` subtracts
// this exact span from the theme-specific K material color.
const ORIGINAL_BACKGROUND_TONE_SPAN = 0.4;

function javaRound(value: number) {
	return Math.floor(value + 0.5);
}

function backgroundMultiplier(phase: number, baseTone: number) {
	// Source: LauncherSmartisanNew `PageScrollAnimationRotatePage.u()`:
	// `K - abs(abs((k - round(k)) * 2) - 1) * 0.4`.
	return baseTone - Math.abs(Math.abs(phase * 2) - 1) * ORIGINAL_BACKGROUND_TONE_SPAN;
}

function hiddenPage(context: Readonly<PageMotionContext>, pageIndex: number): PageMotionPageFrame {
	return {
		pageIndex,
		source: "desktop-page",
		pose: createSpatialNode({
			x: context.surface.center.x,
			y: context.surface.center.y,
			z: 0,
		}),
		visible: false,
		alpha: 1,
		renderOrder: pageIndex,
	};
}

function pageFrame(
	context: Readonly<PageMotionContext>,
	pageIndex: number,
	x: number,
	z: number,
	rotationY: number,
): PageMotionPageFrame {
	const pose = createSpatialNode({
		x: context.surface.center.x + x,
		y: context.surface.center.y,
		z,
	});
	pose.rotation.y = rotationY;
	return {
		pageIndex,
		source: pageIndex === -1 || pageIndex === context.pageCount ? "boundary-empty" : "desktop-page",
		pose,
		visible: true,
		alpha: 1,
		renderOrder: Math.round(pose.position.z * 1000) + pageIndex,
		surfaceLighting: {
			kind: "original-directional",
			lightDirection: { x: 0, y: 0, z: -1 },
		},
	};
}

/** Original value 3: PageScrollAnimationRotatePage.java (`h.u()`). */
export const rotatePageMotionStrategy: PageMotionStrategy = {
	definition: PAGE_EFFECT_CATALOG[3],
	depthFeedback: "none",
	settleDurationMs: defaultPageMotionStrategy.settleDurationMs,
	sample(context) {
		if (context.timeline.phase === "idle") {
			return {
				...defaultPageMotionStrategy.sample({ ...context, horizontalSinkDepth: 0 }),
				effectId: "rotate-page",
			};
		}

		const pagePosition = -context.pageOffset / context.pageStride;
		const pivotPage = javaRound(pagePosition);
		const phase = pagePosition - pivotPage;
		const width = context.surface.size.width;
		const radius = width / 2;
		const pages = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			hiddenPage(context, pageIndex),
		);
		let boundaryPage: PageMotionPageFrame | undefined;
		const hasPageSource = (pageIndex: number) => pageIndex >= -1 && pageIndex <= context.pageCount;
		const putPage = (pageIndex: number, frame: PageMotionPageFrame) => {
			if (pageIndex === -1 || pageIndex === context.pageCount) boundaryPage = frame;
			else pages[pageIndex] = frame;
		};
		let centerRotation = -phase * HALF_TURN;

		if (phase >= 0) {
			if (hasPageSource(pivotPage)) {
				const x = radius - phase * width - Math.cos(centerRotation) * radius;
				const z = Math.sin(centerRotation) * radius;
				putPage(pivotPage, pageFrame(context, pivotPage, x, z, centerRotation));
			}
			const nextPage = pivotPage + 1;
			if (hasPageSource(nextPage)) {
				const rotation = (1 - phase) * HALF_TURN;
				const x = radius - phase * width + Math.cos(rotation) * radius;
				const z = -Math.sin(rotation) * radius;
				putPage(nextPage, pageFrame(context, nextPage, x, z, rotation));
			}
		} else {
			const previousPage = pivotPage - 1;
			if (hasPageSource(previousPage)) {
				const rotation = (-1 - phase) * HALF_TURN;
				const x = -radius - phase * width - Math.cos(rotation) * radius;
				const z = Math.sin(rotation) * radius;
				putPage(previousPage, pageFrame(context, previousPage, x, z, rotation));
			}
			if (hasPageSource(pivotPage)) {
				const x = -radius - phase * width + Math.cos(centerRotation) * radius;
				const z = -Math.sin(centerRotation) * radius;
				putPage(pivotPage, pageFrame(context, pivotPage, x, z, centerRotation));
			}
		}

		const renderedPages = boundaryPage ? [...pages, boundaryPage] : pages;
		const visiblePageIndices = renderedPages
			.filter(({ visible }) => visible)
			.map(({ pageIndex }) => pageIndex);
		return {
			effectId: "rotate-page",
			camera: { ...context.camera, center: { ...context.surface.center } },
			requirements: { pageProjection: "projective", slotProjection: "inherit-page" },
			pages: renderedPages,
			slots: [],
			slotBodies: [],
			surfaceShadow:
				visiblePageIndices.length === 2
					? {
							kind: "rotate-page-fold",
							pageIndices: [visiblePageIndices[0]!, visiblePageIndices[1]!],
						}
					: undefined,
			auxiliaries: [
				{
					kind: "background-tone",
					multiplier: backgroundMultiplier(phase, context.appearance.rotatePageBackgroundTone),
				},
				// Source: `PageScrollAnimationRotatePage.w()` enables both original
				// edge-shadow sprites at full material color for the active effect.
				{ kind: "page-edge-shadows", alpha: 1 },
			],
		};
	},
};
