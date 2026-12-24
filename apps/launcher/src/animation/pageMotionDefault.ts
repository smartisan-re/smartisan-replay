import { createSpatialNode, placeNodeAtScreenPoint } from "../layout/spatial";
import { PAGE_EFFECT_CATALOG } from "./pageEffectCatalog";
import type { PageMotionContext, PageMotionStrategy } from "./pageMotion";

function pageCenterX(context: Readonly<PageMotionContext>, pageIndex: number) {
	return context.surface.center.x + pageIndex * context.pageStride + context.pageOffset;
}

function pagePose(context: Readonly<PageMotionContext>, pageIndex: number) {
	const screenCenter = {
		x: pageCenterX(context, pageIndex),
		y: context.surface.center.y,
	};
	const pose = createSpatialNode({ ...screenCenter, z: context.horizontalSinkDepth });
	// Source: original `PageScrollAnimationDefault.u()` scales each Page node
	// to 0.99 without translating it. The inverse projection keeps every page's
	// own screen center fixed while representing that scale as world Z.
	placeNodeAtScreenPoint(pose, screenCenter, context.horizontalSinkDepth, context.camera);
	return pose;
}

/** Original value 0: pages translate on X and share one affine depth plane. */
export const defaultPageMotionStrategy: PageMotionStrategy = {
	definition: PAGE_EFFECT_CATALOG[0],
	depthFeedback: "original-horizontal-sink",
	// Source: base `PageScrollAnimation.mEndScrollAnimTime=0.3f`.
	settleDurationMs: 300,
	sample(context) {
		return {
			effectId: "default",
			camera: context.camera,
			requirements: { pageProjection: "affine", slotProjection: "inherit-page" },
			pages: Array.from({ length: context.pageCount }, (_, pageIndex) => ({
				pageIndex,
				source: "desktop-page" as const,
				pose: pagePose(context, pageIndex),
				visible: true,
				alpha: 1,
				renderOrder: pageIndex,
			})),
			slots: [],
			slotBodies: [],
			auxiliaries: [],
		};
	},
};
