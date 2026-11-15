import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FrameScheduler } from "./FrameScheduler";

let nextFrameId = 0;
let frames = new Map<number, FrameRequestCallback>();

function runNextFrame(time = 0) {
	const entry = frames.entries().next().value;
	if (!entry) throw new Error("No animation frame was scheduled");
	const [id, callback] = entry;
	frames.delete(id);
	callback(time);
}

beforeEach(() => {
	nextFrameId = 0;
	frames = new Map();
	vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
		const id = ++nextFrameId;
		frames.set(id, callback);
		return id;
	});
	vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
});

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("frame scheduler", () => {
	it("coalesces repeated invalidations into one render frame", () => {
		const render = vi.fn();
		const scheduler = new FrameScheduler(render);
		scheduler.invalidate();
		scheduler.invalidate();
		expect(frames.size).toBe(1);
		runNextFrame();
		expect(render).toHaveBeenCalledOnce();
	});

	it("keeps an animation scheduled until its callback settles", () => {
		const render = vi.fn();
		const animation = vi.fn().mockReturnValueOnce(true).mockReturnValueOnce(false);
		const scheduler = new FrameScheduler(render);
		scheduler.start("lift", animation);
		runNextFrame(10);
		expect(frames.size).toBe(1);
		runNextFrame(20);
		expect(animation).toHaveBeenCalledTimes(2);
		expect(render).toHaveBeenCalledTimes(2);
		expect(frames.size).toBe(0);
	});

	it("does not call a stopped animation that still has a queued frame", () => {
		const animation = vi.fn(() => true);
		const scheduler = new FrameScheduler(vi.fn());
		scheduler.start("destroyed-cell", animation);
		scheduler.stop("destroyed-cell");
		runNextFrame();
		expect(animation).not.toHaveBeenCalled();
		expect(frames.size).toBe(0);
	});

	it("releases its render lock and removes a failed animation", () => {
		const render = vi.fn();
		const scheduler = new FrameScheduler(render);
		scheduler.start("broken-adapter", () => {
			throw new Error("render adapter failed");
		});

		expect(() => runNextFrame()).toThrow("render adapter failed");
		expect(frames.size).toBe(0);

		scheduler.invalidate();
		expect(frames.size).toBe(1);
		runNextFrame();
		expect(render).toHaveBeenCalledOnce();
		expect(frames.size).toBe(0);
	});
});
