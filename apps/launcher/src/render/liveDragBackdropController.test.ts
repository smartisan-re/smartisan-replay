import type { Texture } from "pixi.js";
import { describe, expect, it } from "vitest";
import {
	LIVE_DRAG_BACKDROP_CROSSFADE,
	LiveDragBackdropController,
	type LiveDragBackdropCapture,
	type LiveDragBackdropScheduler,
	type LiveDragBackdropSurfaceComposer,
	type LiveDragBackdropTarget,
} from "./liveDragBackdropController";
import type { BackdropCompositeThemeSurfaceView } from "./themeSurface";

function createHarness(attachSucceeds = true) {
	const events: string[] = [];
	let now = 0;
	const callbacks = new Map<string, (time: number) => boolean>();
	const scheduler: LiveDragBackdropScheduler = {
		invalidate: () => events.push("invalidate"),
		start: (name, callback) => {
			events.push(`start:${name}`);
			callbacks.set(name, callback);
		},
		stop: (name) => {
			events.push(`stop:${name}`);
			callbacks.delete(name);
		},
	};
	const capture: LiveDragBackdropCapture = {
		blurredTexture: {} as Texture,
		beginFrame: () => events.push("capture:begin-frame"),
		prepare: ({ x }) => events.push(`capture:prepare:${x}`),
		setActive: (active) => events.push(`capture:active:${active}`),
	};
	const surfaces: LiveDragBackdropSurfaceComposer = {
		setLiveBackdrop: (_surface, texture) => {
			events.push(texture ? "surface:attach" : "surface:detach");
			return !texture || attachSucceeds;
		},
		setLiveBackdropBlend: (_surface, blend) => {
			events.push(`surface:blend:${blend}`);
			return true;
		},
	};
	const controller = new LiveDragBackdropController({
		capture,
		scheduler,
		surfaces,
		now: () => now,
	});
	const surface = {} as BackdropCompositeThemeSurfaceView;
	const target: LiveDragBackdropTarget = {
		identity: {},
		surface,
		frame: () => ({ x: 12, y: 34, width: 56, height: 78 }),
	};
	const advanceTo = (time: number) => {
		now = time;
		const callback = callbacks.get(LIVE_DRAG_BACKDROP_CROSSFADE);
		if (callback && !callback(time)) callbacks.delete(LIVE_DRAG_BACKDROP_CROSSFADE);
	};
	return { advanceTo, callbacks, controller, events, surface, target };
}

describe("LiveDragBackdropController", () => {
	it("attaches before capture and evaluates the latest frame before rendering", () => {
		const { controller, events, target } = createHarness();
		controller.setTarget(target);
		controller.beginFrame();
		controller.prepare();

		expect(events.indexOf("surface:attach")).toBeLessThan(events.indexOf("capture:active:true"));
		expect(events).toContain("surface:blend:0");
		expect(events).toContain("capture:begin-frame");
		expect(events).toContain("capture:prepare:12");
	});

	it("keeps capture and the surface attached until pointer-up fade-out completes", () => {
		const { advanceTo, controller, events, target } = createHarness();
		controller.setTarget(target);
		advanceTo(100);
		events.length = 0;

		controller.setTarget(undefined);
		expect(events).not.toContain("surface:detach");
		expect(events).not.toContain("capture:active:false");
		advanceTo(200);
		expect(events).toContain("capture:active:false");
		expect(events).toContain("surface:detach");
	});

	it("reverses a partially completed fade without changing the sampled blend", () => {
		const { advanceTo, controller, events, target } = createHarness();
		controller.setTarget(target);
		advanceTo(50);
		controller.setTarget(undefined);
		advanceTo(75);
		const beforeReverse = events.filter((event) => event.startsWith("surface:blend:")).at(-1);

		controller.setTarget(target);
		const afterReverse = events.filter((event) => event.startsWith("surface:blend:")).at(-1);
		expect(afterReverse).toBe(beforeReverse);
		expect(events).not.toContain("surface:detach");
	});

	it("freezes a zero-distance landing but keeps its last sample through fade-out", () => {
		const { advanceTo, controller, events, target } = createHarness();
		controller.setTarget(target);
		advanceTo(100);
		events.length = 0;

		controller.setTarget(undefined);
		controller.freezeCapture();
		expect(events).toContain("capture:active:false");
		expect(events).not.toContain("surface:detach");
		advanceTo(200);
		expect(events).toContain("surface:detach");
	});

	it("atomically detaches the previous Cell before attaching a new one", () => {
		const { controller, events, surface, target } = createHarness();
		controller.setTarget(target);
		events.length = 0;
		controller.setTarget({ ...target, identity: {}, surface });

		expect(events.indexOf("surface:detach")).toBeLessThan(events.indexOf("surface:attach"));
	});

	it("surfaces a violated validated capability instead of silently skipping the effect", () => {
		const { controller, target } = createHarness(false);
		expect(() => controller.setTarget(target)).toThrow(
			"Validated live drag backdrop could not attach its composite surface",
		);
	});

	it("clears animation, capture, blend, and attachment as one teardown", () => {
		const { callbacks, controller, events, target } = createHarness();
		controller.setTarget(target);
		events.length = 0;
		controller.clear();

		expect(callbacks.size).toBe(0);
		expect(events).toContain("capture:active:false");
		expect(events).toContain("surface:blend:0");
		expect(events).toContain("surface:detach");
	});
});
