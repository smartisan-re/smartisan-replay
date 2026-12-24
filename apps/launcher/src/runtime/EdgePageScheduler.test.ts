import { afterEach, describe, expect, it, vi } from "vitest";
import { EdgePageScheduler } from "./EdgePageScheduler";

afterEach(() => {
	vi.useRealTimers();
});

describe("edge page scheduler", () => {
	it("waits for the desktop dwell before switching", () => {
		vi.useFakeTimers();
		const scheduler = new EdgePageScheduler();
		const onElapsed = vi.fn();
		scheduler.arm(1, 800, onElapsed);

		vi.advanceTimersByTime(799);
		expect(onElapsed).not.toHaveBeenCalled();
		vi.advanceTimersByTime(1);
		expect(onElapsed).toHaveBeenCalledWith(1);
	});

	it("keeps the first armed direction until it is cancelled", () => {
		vi.useFakeTimers();
		const scheduler = new EdgePageScheduler();
		const onElapsed = vi.fn();
		scheduler.arm(-1, 800, onElapsed);
		scheduler.arm(1, 800, onElapsed);

		vi.advanceTimersByTime(800);
		expect(onElapsed).toHaveBeenCalledOnce();
		expect(onElapsed).toHaveBeenCalledWith(-1);
	});

	it("keeps a zero-delay folder switch asynchronous and cancellable", () => {
		vi.useFakeTimers();
		const scheduler = new EdgePageScheduler();
		const onElapsed = vi.fn();
		scheduler.arm(1, 0, onElapsed);
		expect(onElapsed).not.toHaveBeenCalled();

		scheduler.cancel();
		vi.runAllTimers();
		expect(onElapsed).not.toHaveBeenCalled();
	});
});
