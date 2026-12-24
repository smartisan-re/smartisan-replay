/**
 * Transparent launcher surfaces use deterministic painter queues because alpha
 * blending and stencil masks (page dots/folder scissor) are order-dependent.
 * Positive spatial Z is mapped to zIndex only inside a queue; modal ownership
 * still wins across queues. Ordinary roots do not share a depth buffer; only
 * the value-1 projective Cell composition opts into depth testing.
 *
 * Source: original page, Dock and system-bar nodes all use SMEngine render
 * queue 1 with depth testing (`view/j0/c.java`, `view/t.java`, `view/c0.java`),
 * while `UnlockAnimationXML.c.a/d/e()` gives them independent Z tracks. Pixi's
 * painter renderer cannot reproduce that cross-root depth comparison, so the
 * page scene temporarily owns the top of the non-modal scene during unlock.
 *
 * Web adaptation: in the stable desktop scene, pages paint above the Dock so
 * page Cell shadows and projective overflow own their shared boundary. A Dock
 * replacement target temporarily enters `dockReplacement` while it rises and
 * returns, keeping it in the capturable base scene but above every page queue.
 * A Cell displaced back to a page then moves to `dragRoot` until its landing
 * transaction finishes. The trash is a drop target behind the actively held
 * Cell, not a modal that covers it (user-verified 8.5.3 device behavior).
 * Effect-owned shadows whose original world Z is behind Launcher chrome use
 * a separate lower queue; projective geometry may
 * independently enter the page motion foreground while active.
 */
export const RENDER_QUEUE = {
	baseScene: 0,
	background: 0,
	pageSurfaceShadows: 5,
	dock: 10,
	pages: 20,
	dots: 30,
	systemBars: 35,
	pageMotionPages: 38,
	unlockPages: 39,
	dockReplacement: 39.5,
	trashOverlay: 40,
	drag: 50,
	folder: 60,
	/** WindowManager flip Surface and dim layer sit above Launcher-owned UI. */
	appLaunch: 70,
} as const;

export function desktopPageRenderQueue(unlockActive: boolean, pageOverflowOverChrome = false) {
	if (unlockActive) return RENDER_QUEUE.unlockPages;
	return pageOverflowOverChrome ? RENDER_QUEUE.pageMotionPages : RENDER_QUEUE.pages;
}

export function spatialOrder(z: number) {
	return Math.round(z * 1000);
}
