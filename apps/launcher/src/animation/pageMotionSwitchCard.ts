import { createSpatialNode } from "../layout/spatial";
import { PAGE_EFFECT_CATALOG } from "./pageEffectCatalog";
import type { PageMotionContext, PageMotionPageFrame, PageMotionStrategy } from "./pageMotion";
import { defaultPageMotionStrategy } from "./pageMotionDefault";

// Source: LauncherSmartisanNew `PageScrollAnimationSwitchCard.t()` shifts the
// page that sits behind the moving card down by 24 original render layers.
const BACK_CARD_RENDER_ORDER = -24;
const FRONT_CARD_RENDER_ORDER = 0;

// Source: `PageScrollAnimationSwitchCard.t()` uses 0.2 as the complete scale
// span and 0.8 as the resting scale of the card behind the active page.
const CARD_SCALE_SPAN = 0.2;
const BACK_CARD_BASE_SCALE = 0.8;

// Source: `PageScrollAnimationSwitchCard.n()` multiplies the launcher
// background by 0.9 for the complete active effect lifetime.
const ACTIVE_BACKGROUND_TONE = 0.9;

// Source: the `HELP_SCROLL_ANIM_ZOOMIN` GlobalColorMaterial in
// `PageScrollAnimationSwitchCard.t()` uses 0.62 in both directional cubics.
const SHADE_MAX_ALPHA = 0.62;

// Web render-adapter mapping: the original shade is layer 50, while the back
// page is shifted by -24 and the front page keeps its normal layers. A page is
// one captured Mesh on WebGL, so -1 preserves the same between-card ordering.
const SHADE_RENDER_ORDER = -1;

function javaRound(value: number) {
	return Math.floor(value + 0.5);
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
		renderOrder: FRONT_CARD_RENDER_ORDER,
	};
}

function cardFrame(
	context: Readonly<PageMotionContext>,
	pageIndex: number,
	x: number,
	scale: number,
	renderOrder: number,
): PageMotionPageFrame {
	const pose = createSpatialNode({
		x: context.surface.center.x + x,
		y: context.surface.center.y,
		z: 0,
	});
	pose.scale = scale;
	return {
		pageIndex,
		source: "desktop-page",
		pose,
		visible: true,
		alpha: 1,
		renderOrder,
	};
}

function shadeAlpha(phase: number) {
	if (phase > 0) return ((phase - 1) ** 3 + 1) * SHADE_MAX_ALPHA;
	// Source: at exactly 0 the original returns before enabling the initially
	// hidden shade; for a negative phase it starts nearly opaque over the newly
	// exposed back card. A total frame therefore resolves the aligned state to 0.
	if (phase === 0) return 0;
	return (phase ** 3 + 1) * SHADE_MAX_ALPHA;
}

/** Original value 6: PageScrollAnimationSwitchCard.java (`j.n()/t()/l()`). */
export const switchCardMotionStrategy: PageMotionStrategy = {
	definition: PAGE_EFFECT_CATALOG[6],
	depthFeedback: "none",
	settleDurationMs: defaultPageMotionStrategy.settleDurationMs,
	sample(context) {
		if (context.timeline.phase === "idle") {
			return {
				...defaultPageMotionStrategy.sample({ ...context, horizontalSinkDepth: 0 }),
				effectId: "switch-card",
			};
		}

		const pagePosition = -context.pageOffset / context.pageStride;
		const pivotPage = javaRound(pagePosition);
		const phase = pagePosition - pivotPage;
		const pages = Array.from({ length: context.pageCount }, (_, pageIndex) =>
			hiddenPage(context, pageIndex),
		);
		const putPage = (pageIndex: number, frame: PageMotionPageFrame) => {
			if (pageIndex >= 0 && pageIndex < context.pageCount) pages[pageIndex] = frame;
		};

		if (phase > 0) {
			putPage(
				pivotPage,
				cardFrame(context, pivotPage, 0, 1 - CARD_SCALE_SPAN * phase, BACK_CARD_RENDER_ORDER),
			);
			putPage(
				pivotPage + 1,
				cardFrame(
					context,
					pivotPage + 1,
					(1 - phase) * context.pageStride,
					1,
					FRONT_CARD_RENDER_ORDER,
				),
			);
		} else {
			putPage(
				pivotPage - 1,
				cardFrame(
					context,
					pivotPage - 1,
					0,
					BACK_CARD_BASE_SCALE - CARD_SCALE_SPAN * phase,
					BACK_CARD_RENDER_ORDER,
				),
			);
			putPage(
				pivotPage,
				cardFrame(context, pivotPage, -phase * context.pageStride, 1, FRONT_CARD_RENDER_ORDER),
			);
		}

		return {
			effectId: "switch-card",
			camera: context.camera,
			requirements: { pageProjection: "projective", slotProjection: "inherit-page" },
			pages,
			slots: [],
			slotBodies: [],
			auxiliaries: [
				{ kind: "background-tone", multiplier: ACTIVE_BACKGROUND_TONE },
				{
					kind: "color-overlay",
					color: 0x000000,
					alpha: shadeAlpha(phase),
					renderOrder: SHADE_RENDER_ORDER,
				},
			],
		};
	},
};
