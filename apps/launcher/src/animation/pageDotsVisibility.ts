import { ease } from "./easing";

/**
 * Source: LauncherSmartisanNew `DotView` (`com.smartisanos.launcher.view.i`).
 * `a(boolean)` creates DOT_APPEAR with 0.1 s duration; DOT_UP completes its
 * 0.1 s rise before scheduling `d(100)` with a 1.0 s delay; `b(boolean)` then
 * creates the 1.0 s DOT_DISAPPEAR fade. All color tracks use interpolator 14,
 * which `com.smartisanos.smengine.a` maps to Cubic.OUT.
 */
export const ORIGINAL_PAGE_DOTS_VISIBILITY = {
	appearDurationMs: 100,
	dotDepthDurationMs: 100,
	lingerDurationMs: 1_000,
	disappearDurationMs: 1_000,
} as const;

export type PageDotsVisibilityPhase = "appearing" | "retiring";

export interface PageDotsVisibilityRun {
	phase: PageDotsVisibilityPhase;
	fromAlpha: number;
}

export interface PageDotsVisibilitySample {
	alpha: number;
	complete: boolean;
}

export function beginPageDotsVisibility(
	fromAlpha: number,
	phase: PageDotsVisibilityPhase,
): PageDotsVisibilityRun {
	return { phase, fromAlpha: Math.min(1, Math.max(0, fromAlpha)) };
}

export function samplePageDotsVisibility(
	run: Readonly<PageDotsVisibilityRun>,
	elapsedMs: number,
): PageDotsVisibilitySample {
	const elapsed = Math.max(0, elapsedMs);
	if (run.phase === "appearing") {
		const progress = elapsed / ORIGINAL_PAGE_DOTS_VISIBILITY.appearDurationMs;
		return {
			alpha: run.fromAlpha + (1 - run.fromAlpha) * ease("CUBIC_OUT", progress),
			complete: progress >= 1,
		};
	}

	const fadeStartMs =
		ORIGINAL_PAGE_DOTS_VISIBILITY.dotDepthDurationMs +
		ORIGINAL_PAGE_DOTS_VISIBILITY.lingerDurationMs;
	if (elapsed < fadeStartMs) return { alpha: run.fromAlpha, complete: false };
	const progress = (elapsed - fadeStartMs) / ORIGINAL_PAGE_DOTS_VISIBILITY.disappearDurationMs;
	return {
		alpha: run.fromAlpha * (1 - ease("CUBIC_OUT", progress)),
		complete: progress >= 1,
	};
}
