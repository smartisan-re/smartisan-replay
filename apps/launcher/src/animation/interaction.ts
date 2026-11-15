import { ease } from "./easing";
import type { PageMotionDepthFeedback } from "./pageMotion";

// Values recovered from LauncherSmartisanNew's CellAnimation,
// FolderPageView, and SwitchPageNode implementations.
export const ORIGINAL_INTERACTION = {
	// Source: `CellAnimation.h()` calls `Cell.a(0.99f, false)`, which scales
	// only CellRect[0] (icon) and CellRect[27] (icon shadow).
	pressedIconScale: 0.99,
	// Source: `CellAnimation.h()` queues its color event with `a(0.05f)`.
	// A quick tap can therefore end before transparent icon/text tint appears.
	pressedContentTintDelayMs: 50,
	// Source: CellRect[22] uses black with alpha 0.1 on material-theme press.
	pressedShadeAlpha: 0.1,
	// Source: CellAnimation restores content/CellRect[22] over 0.1s with
	// interpolator 14 (Cubic.Out).
	pressedReleaseDurationMs: 100,
	// Intentional Web presentation improvement: original `CellGaussianPart.f()`
	// performs a render-state handoff after 100 ms but does not interpolate the
	// Gaussian Alpha. Themes whose validated interaction contract enables the
	// reconstructed live layer use that cadence for the user-requested
	// static/live backdrop crossfade; Cubic.Out follows the existing 100 ms Cell
	// release track's interpolator 14.
	dragBackdropCrossfadeDurationMs: 100,
	dragLiftZ: 60,
	// SwitchPageNode only exposes the world-Z track. Device observation shows
	// the presented Cell reaches about 1.1× after the engine's local transform.
	dragPresentationScale: 1.08,
	dockTargetLiftY: -105,
	brickTextureTransitionDurationMs: 300,
	folderMoveDurationMs: 300,
	folderFadeDurationMs: 250,
	folderTitleDelayMs: 100,
	folderTitleOpenDurationMs: 250,
	folderTitleCloseDurationMs: 150,
	folderPreviewFadeOutDurationMs: 150,
	folderPreviewFadeInDelayMs: 50,
	pagerSettleDurationMs: 300,
	// Source: `DotView.a(float,float)` builds DOT_SLIDE with duration 0.4s and
	// interpolator 14 (Cubic.Out), independently of the page settle animation.
	dotSlideDurationMs: 400,
	// Source: `DotView.o=0.9`; `DotView.e()` scales movedDotNode to this value.
	dotSinkScale: 0.9,
	// Source: `PageScrollAnimationDefault.u()` scales every Page node to 0.99.
	pageSinkScale: 0.99,
	pageSinkDurationMs: 100,
	pageRiseDurationMs: 200,
	edgePageTransitionDurationMs: 400,
} as const;

export interface PageDotSlideRun {
	readonly fromOffset: number;
	readonly toOffset: number;
}

export interface PageDotSlideSample {
	readonly offset: number;
	readonly complete: boolean;
}

/** Pure port of DotView's independent DOT_SLIDE position track. */
export function samplePageDotSlide(
	run: Readonly<PageDotSlideRun>,
	elapsedMs: number,
): PageDotSlideSample {
	const progress = Math.min(1, Math.max(0, elapsedMs / ORIGINAL_INTERACTION.dotSlideDurationMs));
	const eased = ease("CUBIC_OUT", progress);
	return {
		offset: run.fromOffset + (run.toOffset - run.fromOffset) * eased,
		complete: progress >= 1,
	};
}

export interface DragBackdropCrossfadeRun {
	readonly from: number;
	readonly to: number;
	readonly durationMs: number;
}

export interface DragBackdropCrossfadeSample {
	readonly blend: number;
	readonly complete: boolean;
}

/**
 * Creates an interruptible crossfade whose remaining duration is proportional
 * to the remaining distance. Reversing midway therefore keeps the same nominal
 * transition rate instead of restarting a full 100 ms from the sampled value.
 */
export function beginDragBackdropCrossfade(from: number, to: number): DragBackdropCrossfadeRun {
	const clampedFrom = Math.min(1, Math.max(0, from));
	const clampedTo = Math.min(1, Math.max(0, to));
	return {
		from: clampedFrom,
		to: clampedTo,
		durationMs:
			Math.abs(clampedTo - clampedFrom) * ORIGINAL_INTERACTION.dragBackdropCrossfadeDurationMs,
	};
}

export function sampleDragBackdropCrossfade(
	run: Readonly<DragBackdropCrossfadeRun>,
	elapsedMs: number,
): DragBackdropCrossfadeSample {
	if (run.durationMs === 0) return { blend: run.to, complete: true };
	const progress = Math.min(1, Math.max(0, elapsedMs / run.durationMs));
	return {
		blend: run.from + (run.to - run.from) * ease("CUBIC_OUT", progress),
		complete: progress >= 1,
	};
}

/** Original transparent-theme press tint is a delayed step, not a fade-in. */
export function pressedContentTintMultiplier(elapsedMs: number, targetMultiplier: number) {
	return elapsedMs < ORIGINAL_INTERACTION.pressedContentTintDelayMs ? 1 : targetMultiplier;
}

/**
 * Source: base `PageScrollAnimation.s()` dispatches `DOT_SINK` for every
 * concrete effect. Only `PageScrollAnimationDefault.u()` separately scales
 * each page to 0.99.
 */
export function pagingDepthScales(pageFeedback: PageMotionDepthFeedback, engaged: boolean) {
	return {
		dot: engaged ? ORIGINAL_INTERACTION.dotSinkScale : 1,
		page:
			engaged && pageFeedback === "original-horizontal-sink"
				? ORIGINAL_INTERACTION.pageSinkScale
				: 1,
	};
}

export interface FolderTransitionSample {
	backdropAlpha: number;
	bookcaseAlpha: number;
	bookcaseProgress: number;
	childDetailsAlpha: number;
	childProgress: number;
	coverAlpha: number;
	previewAlpha: number;
	previewProgress: number;
	titleAlpha: number;
}

export type FolderTransitionDirection = "opening" | "closing";

export function folderChildDetailsAlpha(
	phase: FolderTransitionDirection | "open" | "returning",
	isTransitionPage: boolean,
	sampledAlpha: number,
) {
	return phase === "open" || phase === "returning" ? 1 : isTransitionPage ? sampledAlpha : 0;
}

export interface FolderTransitionRun {
	direction: FolderTransitionDirection;
	durationMs: number;
	from: FolderTransitionSample;
}

export function folderTransitionDurationMs(opening: boolean) {
	return opening
		? ORIGINAL_INTERACTION.folderTitleDelayMs + ORIGINAL_INTERACTION.folderTitleOpenDurationMs
		: ORIGINAL_INTERACTION.folderMoveDurationMs;
}

export function sampleFolderTransition(
	elapsedMs: number,
	opening: boolean,
): FolderTransitionSample {
	const moveProgress = Math.min(
		1,
		Math.max(0, elapsedMs / ORIGINAL_INTERACTION.folderMoveDurationMs),
	);
	const fadeProgress = Math.min(
		1,
		Math.max(0, elapsedMs / ORIGINAL_INTERACTION.folderFadeDurationMs),
	);
	const moveEased = ease(opening ? "CUBIC_OUT" : "QUAD_OUT", moveProgress);
	const direction = opening ? moveEased : 1 - moveEased;
	const fadeEased = ease("CUBIC_OUT", fadeProgress);
	const childFade = ease(opening ? "CUBIC_OUT" : "QUAD_OUT", fadeProgress);
	const previewFade = opening
		? 1 - ease("CUBIC_OUT", elapsedMs / ORIGINAL_INTERACTION.folderPreviewFadeOutDurationMs)
		: ease(
				"QUAD_OUT",
				(elapsedMs - ORIGINAL_INTERACTION.folderPreviewFadeInDelayMs) /
					ORIGINAL_INTERACTION.folderFadeDurationMs,
			);
	const titleProgress = opening
		? (elapsedMs - ORIGINAL_INTERACTION.folderTitleDelayMs) /
			ORIGINAL_INTERACTION.folderTitleOpenDurationMs
		: elapsedMs / ORIGINAL_INTERACTION.folderTitleCloseDurationMs;

	return {
		backdropAlpha: opening ? fadeEased : 1 - fadeEased,
		bookcaseAlpha: opening ? moveEased : 1 - moveEased,
		bookcaseProgress: direction,
		childDetailsAlpha: opening ? childFade : 1 - childFade,
		childProgress: direction,
		coverAlpha: opening ? moveEased : 0,
		previewAlpha: previewFade,
		previewProgress: direction,
		titleAlpha: opening ? ease("SINE_OUT", titleProgress) : 1 - ease("CUBIC_OUT", titleProgress),
	};
}

const FOLDER_TRANSITION_TRACKS = [
	"backdropAlpha",
	"bookcaseAlpha",
	"bookcaseProgress",
	"childDetailsAlpha",
	"childProgress",
	"coverAlpha",
	"previewAlpha",
	"previewProgress",
	"titleAlpha",
] as const satisfies readonly (keyof FolderTransitionSample)[];

function folderTransitionEndpoint(direction: FolderTransitionDirection) {
	const opening = direction === "opening";
	return sampleFolderTransition(folderTransitionDurationMs(opening), opening);
}

export function beginFolderTransition(
	from: FolderTransitionSample,
	direction: FolderTransitionDirection,
): FolderTransitionRun {
	const remaining = direction === "opening" ? 1 - from.bookcaseProgress : from.bookcaseProgress;
	return {
		direction,
		durationMs:
			folderTransitionDurationMs(direction === "opening") * Math.min(1, Math.max(0, remaining)),
		from: { ...from },
	};
}

export function sampleFolderTransitionRun(run: FolderTransitionRun, elapsedMs: number) {
	const opening = run.direction === "opening";
	const fullDuration = folderTransitionDurationMs(opening);
	const progress = run.durationMs === 0 ? 1 : Math.min(1, Math.max(0, elapsedMs / run.durationMs));
	const profile = sampleFolderTransition(progress * fullDuration, opening);
	const profileStart = sampleFolderTransition(0, opening);
	const target = folderTransitionEndpoint(run.direction);
	const overallWeight = opening ? profile.bookcaseProgress : 1 - profile.bookcaseProgress;
	const sample = {} as FolderTransitionSample;

	for (const track of FOLDER_TRANSITION_TRACKS) {
		const profileDistance = target[track] - profileStart[track];
		const weight =
			Math.abs(profileDistance) < 0.000_001
				? overallWeight
				: Math.min(1, Math.max(0, (profile[track] - profileStart[track]) / profileDistance));
		sample[track] = run.from[track] + (target[track] - run.from[track]) * weight;
	}

	// The original close timeline removes the front cover as soon as motion
	// begins. Keep that behavior while every spatial/fade track remains
	// continuous and reversible.
	if (!opening && elapsedMs > 0) sample.coverAlpha = 0;
	return sample;
}
