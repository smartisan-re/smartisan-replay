export type AnimationFrameCallback = (time: number) => boolean;

export class FrameScheduler {
	private readonly animations = new Map<string, AnimationFrameCallback>();
	private frameId: number | undefined;
	private dirty = false;
	private rendering = false;
	private readonly render: () => void;

	constructor(render: () => void) {
		this.render = render;
	}

	invalidate() {
		this.dirty = true;
		this.schedule();
	}

	start(name: string, callback: AnimationFrameCallback) {
		this.animations.set(name, callback);
		this.schedule();
	}

	stop(name: string) {
		this.animations.delete(name);
	}

	destroy() {
		if (this.frameId !== undefined) cancelAnimationFrame(this.frameId);
		this.frameId = undefined;
		this.animations.clear();
	}

	private schedule() {
		if (this.frameId !== undefined || this.rendering) return;
		this.frameId = requestAnimationFrame(this.onFrame);
	}

	private readonly onFrame = (time: number) => {
		this.frameId = undefined;
		this.rendering = true;
		this.dirty = false;
		let completed = false;
		try {
			for (const [name, callback] of this.animations) {
				try {
					if (!callback(time)) this.animations.delete(name);
				} catch (error) {
					// A failed adapter must not remain a permanently recurring writer.
					// Preserve the original error while releasing the scheduler lock.
					this.animations.delete(name);
					throw error;
				}
			}

			this.render();
			completed = true;
		} finally {
			this.rendering = false;
			// Do not create an exception loop. A later explicit invalidation or
			// animation start can resume the scheduler after the error is reported.
			if (completed && (this.dirty || this.animations.size > 0)) this.schedule();
		}
	};
}
