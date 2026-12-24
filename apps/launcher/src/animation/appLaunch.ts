export type AppLaunchTarget = 0 | 1;

export type AppLaunchPhase = "desktop" | "opening" | "app" | "closing";

export interface AppLaunchFrame {
	readonly progress: number;
	readonly target: AppLaunchTarget;
	readonly phase: AppLaunchPhase;
	readonly settled: boolean;
	readonly surfaceInteractive: boolean;
}

export interface AppLaunchTransitionRun {
	readonly from: number;
	readonly target: AppLaunchTarget;
	readonly startedAtMs: number;
	readonly durationMs: number;
}

function unitProgress(value: number, name: string) {
	if (!Number.isFinite(value) || value < 0 || value > 1) {
		throw new RangeError(`${name} must be a finite number in [0, 1]`);
	}
	return value;
}

function nonNegativeDuration(value: number) {
	if (!Number.isFinite(value) || value < 0) {
		throw new RangeError("fullDurationMs must be a finite non-negative number");
	}
	return value;
}

export function appLaunchFrame(
	progress: number,
	target: AppLaunchTarget,
	settled: boolean,
): AppLaunchFrame {
	const value = unitProgress(progress, "progress");
	if (settled && value !== target) {
		throw new RangeError("A settled app launch frame must be at its target endpoint");
	}
	const phase: AppLaunchPhase = settled
		? target === 1
			? "app"
			: "desktop"
		: target === 1
			? "opening"
			: "closing";

	return {
		progress: value,
		target,
		phase,
		settled,
		surfaceInteractive: phase === "app",
	};
}

/**
 * Creates a backend-neutral 0..1 clock for the launch transition.
 *
 * This clock intentionally stays linear. The original WindowManager geometry,
 * easing, lighting, and surface hand-off will be sampled from this progress in
 * the visual-motion layer instead of being baked into lifecycle state. A
 * redirect scales its duration by the remaining distance, so repeated reverse
 * requests preserve progress without restarting a full-duration run.
 */
export function beginAppLaunchTransition(
	from: number,
	target: AppLaunchTarget,
	startedAtMs: number,
	fullDurationMs: number,
): AppLaunchTransitionRun {
	const start = unitProgress(from, "from");
	if (!Number.isFinite(startedAtMs)) {
		throw new RangeError("startedAtMs must be finite");
	}
	return {
		from: start,
		target,
		startedAtMs,
		durationMs: Math.abs(target - start) * nonNegativeDuration(fullDurationMs),
	};
}

export function sampleAppLaunchTransition(
	run: Readonly<AppLaunchTransitionRun>,
	nowMs: number,
): AppLaunchFrame {
	if (!Number.isFinite(nowMs)) throw new RangeError("nowMs must be finite");
	const elapsedMs = Math.max(0, nowMs - run.startedAtMs);
	const fraction = run.durationMs === 0 ? 1 : Math.min(1, elapsedMs / run.durationMs);
	const progress = run.from + (run.target - run.from) * fraction;
	return appLaunchFrame(progress, run.target, fraction === 1);
}
