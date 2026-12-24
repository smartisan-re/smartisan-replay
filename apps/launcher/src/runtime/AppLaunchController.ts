import {
	appLaunchFrame,
	beginAppLaunchTransition,
	sampleAppLaunchTransition,
	type AppLaunchFrame,
	type AppLaunchTarget,
	type AppLaunchTransitionRun,
} from "../animation/appLaunch";
import type { AppSurfaceBackend, AppSurfaceSlot } from "../render/appSurface";

export interface AppLaunchControllerOptions {
	readonly backend: AppSurfaceBackend;
	readonly durationMs: number;
}

export type AppSurfacePresentationMode = "direct" | "flip";

/**
 * Owns one app-surface session and redirects its single 0..1 transition clock.
 *
 * Repeated reversal is an intentional Web improvement requested for this
 * replica. A surface stays mounted through the closing terminal frame and is
 * released only after the backend has applied progress=0, preventing a white
 * flash or disappearing back face during interruption and return. Controller
 * state advances only after backend apply/unmount succeeds; a failed first
 * frame rolls its newly mounted surface back so the session remains retryable.
 */
export class AppLaunchController {
	private readonly backend: AppSurfaceBackend;
	private durationMs: number;
	private surface: AppSurfaceSlot | undefined;
	private surfacePresentationMode: AppSurfacePresentationMode | undefined;
	private run: AppLaunchTransitionRun | undefined;
	private currentFrame: AppLaunchFrame = appLaunchFrame(0, 0, true);
	private destroyed = false;

	constructor(options: AppLaunchControllerOptions) {
		this.backend = options.backend;
		this.durationMs = beginAppLaunchTransition(0, 1, 0, options.durationMs).durationMs;
	}

	get frame() {
		return this.currentFrame;
	}

	get activeAppId() {
		return this.surface?.appId;
	}

	get activePresentationMode() {
		return this.surfacePresentationMode;
	}

	requestOpen(surface: AppSurfaceSlot, nowMs: number) {
		this.assertAlive();
		this.advanceTo(nowMs);
		const claimed = this.claimSurface(surface, "flip");
		try {
			return this.retarget(1, nowMs);
		} catch (error) {
			if (claimed) this.rollbackClaim(surface, error);
			throw error;
		}
	}

	/**
	 * Mounts an application without creating a flip clock.
	 *
	 * Source: Smartisan OS 3.7.5 `IconCellShoter.verifyEnv()` rejects a
	 * `FolderPageView`, while `MainView.showCellClickShadow()` immediately runs
	 * the launch callback for `ItemInfo.isInFolder()`. The DOM surface therefore
	 * receives the stable application endpoint in the same transaction.
	 */
	requestOpenDirect(surface: AppSurfaceSlot) {
		this.assertAlive();
		const claimed = this.claimSurface(surface, "direct");
		if (this.currentFrame.phase === "app") return false;
		try {
			this.commitFrame(appLaunchFrame(1, 1, true), undefined);
			return true;
		} catch (error) {
			if (claimed) this.rollbackClaim(surface, error);
			throw error;
		}
	}

	requestDesktop(nowMs: number) {
		this.assertAlive();
		this.advanceTo(nowMs);
		if (this.surface === undefined) return false;
		if (this.surfacePresentationMode === "direct") {
			this.commitFrame(appLaunchFrame(0, 0, true), undefined);
			return true;
		}
		return this.retarget(0, nowMs);
	}

	/**
	 * Completes only an already-closing surface at the desktop endpoint.
	 *
	 * LauncherScene uses this transaction when a different Cell is tapped during
	 * closing: the old DOM surface must apply its terminal frame and unmount
	 * before the next surface is mounted, while the GPU presentation performs the
	 * matching hand-off in the same input turn.
	 */
	finishClosingImmediately() {
		this.assertAlive();
		if (this.currentFrame.phase !== "closing" || this.surface === undefined) return false;
		this.commitFrame(appLaunchFrame(0, 0, true), undefined);
		return true;
	}

	/** Updates the full-direction duration used by the next transition run. */
	setDurationMs(durationMs: number) {
		this.assertAlive();
		const validated = beginAppLaunchTransition(0, 1, 0, durationMs).durationMs;
		if (validated === this.durationMs) return false;
		this.durationMs = validated;
		return true;
	}

	/** Compatible with `FrameScheduler.start()`: true keeps the named run alive. */
	advance(nowMs: number) {
		this.assertAlive();
		this.advanceTo(nowMs);
		return this.run !== undefined;
	}

	destroy() {
		if (this.destroyed) return;
		this.destroyed = true;
		this.run = undefined;
		try {
			if (this.surface !== undefined) {
				const surface = this.surface;
				this.surface = undefined;
				this.surfacePresentationMode = undefined;
				this.backend.unmount(surface);
			}
		} finally {
			this.backend.destroy();
		}
	}

	private retarget(target: AppLaunchTarget, nowMs: number) {
		if (this.currentFrame.target === target) return false;
		const run = beginAppLaunchTransition(
			this.currentFrame.progress,
			target,
			nowMs,
			this.durationMs,
		);
		const frame =
			run.durationMs === 0
				? sampleAppLaunchTransition(run, nowMs)
				: appLaunchFrame(this.currentFrame.progress, target, false);
		this.commitFrame(frame, frame.settled ? undefined : run);
		return true;
	}

	private advanceTo(nowMs: number) {
		if (this.run === undefined) return;
		const frame = sampleAppLaunchTransition(this.run, nowMs);
		this.commitFrame(frame, frame.settled ? undefined : this.run);
	}

	private claimSurface(surface: AppSurfaceSlot, mode: AppSurfacePresentationMode) {
		if (this.surface === undefined) {
			this.backend.mount(surface);
			this.surface = surface;
			this.surfacePresentationMode = mode;
			return true;
		}
		if (this.surface.appId !== surface.appId || this.surface.element !== surface.element) {
			throw new Error("Cannot replace an app surface before returning to desktop");
		}
		if (this.surfacePresentationMode !== mode) {
			throw new Error("Cannot change an active app surface presentation mode");
		}
		return false;
	}

	private commitFrame(frame: Readonly<AppLaunchFrame>, run: AppLaunchTransitionRun | undefined) {
		this.backend.apply(frame);
		const releasedSurface = frame.settled && frame.target === 0 ? this.surface : undefined;
		if (releasedSurface) this.backend.unmount(releasedSurface);
		this.currentFrame = frame;
		this.run = run;
		if (releasedSurface) {
			this.surface = undefined;
			this.surfacePresentationMode = undefined;
		}
	}

	private rollbackClaim(surface: AppSurfaceSlot, cause: unknown): never {
		try {
			this.backend.unmount(surface);
		} catch (rollbackError) {
			throw new AggregateError(
				[cause, rollbackError],
				"Application surface frame failed and its mount could not be rolled back",
			);
		} finally {
			this.surface = undefined;
			this.surfacePresentationMode = undefined;
		}
		throw cause;
	}

	private assertAlive() {
		if (this.destroyed) throw new Error("AppLaunchController has been destroyed");
	}
}
