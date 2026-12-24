import { describe, expect, it, vi } from "vitest";
import type { AppLaunchFrame } from "../animation/appLaunch";
import type { AppSurfaceBackend, AppSurfaceSlot } from "../render/appSurface";
import { AppLaunchController } from "./AppLaunchController";

function createHarness() {
	const frames: AppLaunchFrame[] = [];
	const mount = vi.fn((_slot: AppSurfaceSlot) => undefined);
	const apply = vi.fn((frame: Readonly<AppLaunchFrame>) => frames.push(frame));
	const unmount = vi.fn((_slot: AppSurfaceSlot) => undefined);
	const destroy = vi.fn();
	const backend: AppSurfaceBackend = {
		mount,
		apply,
		unmount,
		destroy,
	};
	const surface: AppSurfaceSlot = {
		appId: "com.smartisanos.notes",
		element: {} as HTMLElement,
	};
	const controller = new AppLaunchController({
		backend,
		durationMs: 1_000,
	});
	return { apply, controller, destroy, frames, mount, surface, unmount };
}

describe("app launch controller", () => {
	it("supports repeated reversal from the currently rendered progress", () => {
		const { controller, frames, mount, surface, unmount } = createHarness();
		expect(controller.requestOpen(surface, 0)).toBe(true);
		controller.advance(400);
		expect(controller.frame.progress).toBeCloseTo(0.4);

		expect(controller.requestDesktop(400)).toBe(true);
		controller.advance(500);
		expect(controller.frame.progress).toBeCloseTo(0.3);

		expect(controller.requestOpen(surface, 500)).toBe(true);
		controller.advance(600);
		expect(controller.frame.progress).toBeCloseTo(0.4);

		expect(controller.requestDesktop(600)).toBe(true);
		controller.advance(1_000);
		expect(controller.frame).toMatchObject({ progress: 0, phase: "desktop", settled: true });
		expect(mount).toHaveBeenCalledOnce();
		expect(unmount).toHaveBeenCalledOnce();
		expect(frames.some((frame) => frame.phase === "opening")).toBe(true);
		expect(frames.some((frame) => frame.phase === "closing")).toBe(true);
	});

	it("applies the terminal desktop frame before releasing the HTML surface", () => {
		const { apply, controller, surface, unmount } = createHarness();
		controller.requestOpen(surface, 0);
		controller.advance(1_000);
		expect(controller.frame.surfaceInteractive).toBe(true);
		expect(controller.requestDesktop(1_000)).toBe(true);
		controller.advance(2_000);

		const applyOrder = apply.mock.invocationCallOrder.at(-1);
		const unmountOrder = unmount.mock.invocationCallOrder[0];
		expect(applyOrder).toBeLessThan(unmountOrder!);
		expect(controller.activeAppId).toBeUndefined();
	});

	it("keeps a fully opened surface mounted and ignores duplicate targets", () => {
		const { controller, surface, unmount } = createHarness();
		controller.requestOpen(surface, 0);
		expect(controller.requestOpen(surface, 100)).toBe(false);
		controller.advance(1_000);
		expect(controller.advance(2_000)).toBe(false);
		expect(controller.frame.phase).toBe("app");
		expect(unmount).not.toHaveBeenCalled();
	});

	it("hands a direct surface to the app endpoint without creating a transition run", () => {
		const { apply, controller, mount, surface, unmount } = createHarness();

		expect(controller.requestOpenDirect(surface)).toBe(true);
		expect(controller.frame).toMatchObject({ progress: 1, phase: "app", settled: true });
		expect(controller.activePresentationMode).toBe("direct");
		expect(controller.advance(500)).toBe(false);
		expect(mount).toHaveBeenCalledOnce();

		expect(controller.requestDesktop(500)).toBe(true);
		expect(controller.frame).toMatchObject({ progress: 0, phase: "desktop", settled: true });
		expect(apply).toHaveBeenLastCalledWith(controller.frame);
		expect(unmount).toHaveBeenCalledOnce();
		expect(controller.activePresentationMode).toBeUndefined();
	});

	it("uses a changed full duration for the next transition run", () => {
		const { controller, mount, surface } = createHarness();
		expect(controller.setDurationMs(2_000)).toBe(true);
		controller.requestOpen(surface, 0);
		controller.advance(400);
		expect(controller.frame.progress).toBeCloseTo(0.2);
		expect(controller.frame.phase).toBe("opening");
		expect(mount).toHaveBeenCalledOnce();
		expect(controller.setDurationMs(2_000)).toBe(false);
	});

	it("settles immediately when a reversal already sits on the requested endpoint", () => {
		const { controller, surface } = createHarness();
		controller.requestOpen(surface, 0);
		controller.advance(1_000);
		controller.requestDesktop(1_000);
		expect(controller.requestOpen(surface, 1_000)).toBe(true);
		expect(controller.frame).toMatchObject({ progress: 1, phase: "app", settled: true });
		expect(controller.advance(1_000)).toBe(false);
	});

	it("does not allow a second app to replace the live surface", () => {
		const { controller, surface } = createHarness();
		controller.requestOpen(surface, 0);
		expect(() =>
			controller.requestOpen({ appId: "com.smartisanos.weather", element: {} as HTMLElement }, 100),
		).toThrow("Cannot replace an app surface");
	});

	it("can finish an in-flight close before mounting a different surface", () => {
		const { apply, controller, surface, unmount } = createHarness();
		controller.requestOpen(surface, 0);
		controller.advance(1_000);
		controller.requestDesktop(1_000);

		expect(controller.finishClosingImmediately()).toBe(true);
		expect(controller.frame).toMatchObject({ progress: 0, phase: "desktop", settled: true });
		expect(apply).toHaveBeenLastCalledWith(controller.frame);
		expect(unmount).toHaveBeenCalledOnce();
		expect(controller.finishClosingImmediately()).toBe(false);
	});

	it("does not claim a surface when backend mounting fails", () => {
		const { controller, mount, surface } = createHarness();
		mount.mockImplementationOnce(() => {
			throw new Error("mount failed");
		});

		expect(() => controller.requestOpen(surface, 0)).toThrow("mount failed");
		expect(controller.activeAppId).toBeUndefined();
		expect(controller.requestOpen(surface, 0)).toBe(true);
	});

	it("rolls back a newly mounted flip surface when its first frame fails", () => {
		const { apply, controller, mount, surface, unmount } = createHarness();
		apply.mockImplementationOnce(() => {
			throw new Error("apply failed");
		});

		expect(() => controller.requestOpen(surface, 0)).toThrow("apply failed");
		expect(controller.frame).toMatchObject({ phase: "desktop", progress: 0, settled: true });
		expect(controller.activeAppId).toBeUndefined();
		expect(mount).toHaveBeenCalledOnce();
		expect(unmount).toHaveBeenCalledOnce();

		expect(controller.requestOpen(surface, 1)).toBe(true);
		expect(mount).toHaveBeenCalledTimes(2);
	});

	it("rolls back a newly mounted direct surface when its stable frame fails", () => {
		const { apply, controller, surface, unmount } = createHarness();
		apply.mockImplementationOnce(() => {
			throw new Error("apply failed");
		});

		expect(() => controller.requestOpenDirect(surface)).toThrow("apply failed");
		expect(controller.frame.phase).toBe("desktop");
		expect(controller.activeAppId).toBeUndefined();
		expect(unmount).toHaveBeenCalledOnce();
		expect(controller.requestOpenDirect(surface)).toBe(true);
	});

	it("retains the last committed frame when an in-flight sample fails", () => {
		const { apply, controller, surface } = createHarness();
		controller.requestOpen(surface, 0);
		apply.mockImplementationOnce(() => {
			throw new Error("apply failed");
		});

		expect(() => controller.advance(400)).toThrow("apply failed");
		expect(controller.frame).toMatchObject({ phase: "opening", progress: 0 });
		expect(controller.advance(400)).toBe(true);
		expect(controller.frame.progress).toBeCloseTo(0.4);
	});

	it("does not publish the desktop endpoint until unmount succeeds", () => {
		const { controller, surface, unmount } = createHarness();
		controller.requestOpen(surface, 0);
		controller.advance(1_000);
		controller.requestDesktop(1_000);
		unmount.mockImplementationOnce(() => {
			throw new Error("unmount failed");
		});

		expect(() => controller.advance(2_000)).toThrow("unmount failed");
		expect(controller.frame).toMatchObject({ phase: "closing", progress: 1, target: 0 });
		expect(controller.activeAppId).toBe(surface.appId);

		expect(controller.advance(2_000)).toBe(false);
		expect(controller.frame.phase).toBe("desktop");
		expect(controller.activeAppId).toBeUndefined();
	});

	it("releases the mounted surface exactly once during teardown", () => {
		const { controller, destroy, surface, unmount } = createHarness();
		controller.requestOpen(surface, 0);
		controller.destroy();
		controller.destroy();
		expect(unmount).toHaveBeenCalledOnce();
		expect(destroy).toHaveBeenCalledOnce();
	});

	it("starts a new surface lifecycle after a complete return to desktop", () => {
		const { controller, mount, surface, unmount } = createHarness();
		controller.requestOpen(surface, 0);
		controller.advance(1_000);
		controller.requestDesktop(1_000);
		controller.advance(2_000);

		const secondSurface = { ...surface, element: {} as HTMLElement };
		expect(controller.requestOpen(secondSurface, 2_001)).toBe(true);
		expect(controller.frame.phase).toBe("opening");
		expect(controller.activeAppId).toBe(surface.appId);
		expect(mount).toHaveBeenCalledTimes(2);
		expect(unmount).toHaveBeenCalledOnce();
	});
});
