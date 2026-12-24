import type { Texture } from "pixi.js";
import { beginDragBackdropCrossfade, sampleDragBackdropCrossfade } from "../animation/interaction";
import type { LiveBackdropFrame } from "./liveDragBackdropRenderer";
import type { BackdropCompositeThemeSurfaceView } from "./themeSurface";

export const LIVE_DRAG_BACKDROP_CROSSFADE = "live-drag-backdrop-crossfade";

export interface LiveDragBackdropCapture {
	readonly blurredTexture: Texture;
	beginFrame(): void;
	prepare(frame: Readonly<LiveBackdropFrame>): void;
	setActive(active: boolean): void;
}

export interface LiveDragBackdropSurfaceComposer {
	setLiveBackdrop(
		view: Readonly<BackdropCompositeThemeSurfaceView>,
		texture: Texture | undefined,
	): boolean;
	setLiveBackdropBlend(view: Readonly<BackdropCompositeThemeSurfaceView>, blend: number): boolean;
}

export interface LiveDragBackdropScheduler {
	invalidate(): void;
	start(name: string, callback: (time: number) => boolean): void;
	stop(name: string): void;
}

export interface LiveDragBackdropTarget {
	/** Stable identity of the detached Cell that owns this presentation. */
	readonly identity: object;
	readonly surface: BackdropCompositeThemeSurfaceView;
	/** Evaluated immediately before capture so motion never leaves stale bounds. */
	readonly frame: () => Readonly<LiveBackdropFrame>;
}

export interface LiveDragBackdropControllerOptions {
	readonly capture: LiveDragBackdropCapture;
	readonly scheduler: LiveDragBackdropScheduler;
	readonly surfaces: LiveDragBackdropSurfaceComposer;
	readonly now?: () => number;
}

/**
 * Owns the one live Gaussian surface transaction. The scene selects a Cell and
 * supplies its current frame; this controller alone attaches the shared Mesh,
 * advances the reversible crossfade, freezes capture for landing, and detaches
 * after the last visible sample.
 */
export class LiveDragBackdropController {
	private readonly capture: LiveDragBackdropCapture;
	private readonly scheduler: LiveDragBackdropScheduler;
	private readonly surfaces: LiveDragBackdropSurfaceComposer;
	private readonly now: () => number;
	private target: LiveDragBackdropTarget | undefined;
	private blend = 0;
	private blendTarget: 0 | 1 = 0;

	constructor(options: Readonly<LiveDragBackdropControllerOptions>) {
		this.capture = options.capture;
		this.scheduler = options.scheduler;
		this.surfaces = options.surfaces;
		this.now = options.now ?? (() => performance.now());
	}

	beginFrame() {
		this.capture.beginFrame();
	}

	prepare() {
		if (this.target) this.capture.prepare(this.target.frame());
	}

	setTarget(next: Readonly<LiveDragBackdropTarget> | undefined) {
		if (!next) {
			this.animateTo(0);
			return;
		}

		if (this.target?.identity === next.identity && this.target.surface === next.surface) {
			this.target = next;
			this.capture.setActive(true);
			this.animateTo(1);
			this.scheduler.invalidate();
			return;
		}

		this.clear();
		if (!this.surfaces.setLiveBackdrop(next.surface, this.capture.blurredTexture)) {
			throw new Error("Validated live drag backdrop could not attach its composite surface");
		}
		this.target = next;
		this.blend = 0;
		this.blendTarget = 0;
		this.surfaces.setLiveBackdropBlend(next.surface, 0);
		this.capture.setActive(true);
		this.animateTo(1);
		this.scheduler.invalidate();
	}

	/** Stops feedback capture while the already sampled surface finishes fading. */
	freezeCapture() {
		this.capture.setActive(false);
	}

	/** Immediately releases all presentation and GPU bindings owned by this transaction. */
	clear() {
		this.scheduler.stop(LIVE_DRAG_BACKDROP_CROSSFADE);
		this.capture.setActive(false);
		if (this.target) {
			this.surfaces.setLiveBackdropBlend(this.target.surface, 0);
			this.surfaces.setLiveBackdrop(this.target.surface, undefined);
		}
		this.target = undefined;
		this.blend = 0;
		this.blendTarget = 0;
		this.scheduler.invalidate();
	}

	private animateTo(targetBlend: 0 | 1) {
		const current = this.target;
		if (!current) {
			if (targetBlend === 0) this.capture.setActive(false);
			return;
		}
		if (this.blendTarget === targetBlend) return;

		this.scheduler.stop(LIVE_DRAG_BACKDROP_CROSSFADE);
		this.blendTarget = targetBlend;
		const run = beginDragBackdropCrossfade(this.blend, targetBlend);
		const startedAt = this.now();
		const identity = current.identity;
		const surface = current.surface;
		const stillOwnsSurface = () =>
			this.target?.identity === identity && this.target.surface === surface;
		const sampleAndApply = (elapsedMs: number) => {
			const sample = sampleDragBackdropCrossfade(run, elapsedMs);
			this.blend = sample.blend;
			this.surfaces.setLiveBackdropBlend(surface, sample.blend);
			if (sample.complete && targetBlend === 0 && stillOwnsSurface()) {
				this.capture.setActive(false);
				this.surfaces.setLiveBackdrop(surface, undefined);
				this.target = undefined;
				this.blend = 0;
				this.blendTarget = 0;
			}
			return sample.complete;
		};

		if (sampleAndApply(0)) {
			this.scheduler.invalidate();
			return;
		}
		this.scheduler.start(LIVE_DRAG_BACKDROP_CROSSFADE, (time) => {
			if (!stillOwnsSurface()) return false;
			const complete = sampleAndApply(time - startedAt);
			this.scheduler.invalidate();
			return !complete;
		});
	}
}
