export type EdgePageDirection = -1 | 1;

export class EdgePageScheduler {
	private timer: ReturnType<typeof setTimeout> | undefined;
	private direction: EdgePageDirection | undefined;

	arm(
		direction: EdgePageDirection | undefined,
		delayMs: number,
		onElapsed: (direction: EdgePageDirection) => void,
	) {
		if (direction === undefined) {
			this.cancel();
			return;
		}
		if (this.timer !== undefined) return;

		this.direction = direction;
		this.timer = setTimeout(() => {
			const armedDirection = this.direction;
			this.timer = undefined;
			this.direction = undefined;
			if (armedDirection !== undefined) onElapsed(armedDirection);
		}, delayMs);
	}

	cancel() {
		if (this.timer !== undefined) clearTimeout(this.timer);
		this.timer = undefined;
		this.direction = undefined;
	}
}
