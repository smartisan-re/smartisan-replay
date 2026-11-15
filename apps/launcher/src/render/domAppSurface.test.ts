// @vitest-environment happy-dom

import { describe, expect, it } from "vitest";
import { appLaunchFrame } from "../animation/appLaunch";
import type { AppSurfaceSlot } from "./appSurface";
import { DomAppSurfaceBackend } from "./domAppSurface";

function createHarness() {
	const host = document.createElement("div");
	const element = document.createElement("section");
	const slot: AppSurfaceSlot = { appId: "notes", element };
	const backend = new DomAppSurfaceBackend(host);
	return { backend, element, host, slot };
}

describe("DOM app-surface backend", () => {
	it("keeps a mounted transition surface hidden until the app endpoint", () => {
		const { backend, element, host, slot } = createHarness();
		backend.mount(slot);
		backend.apply(appLaunchFrame(0.4, 1, false));

		expect(host.hidden).toBe(true);
		expect(host.dataset).toMatchObject({ appId: "notes", appLaunchPhase: "opening" });
		expect(host.style.pointerEvents).toBe("none");
		expect(element.getAttribute("aria-hidden")).toBe("true");
		expect(element.parentElement).toBe(host);

		backend.apply(appLaunchFrame(1, 1, true));
		expect(host.hidden).toBe(false);
		expect(host.style.pointerEvents).toBe("auto");
		expect(element.getAttribute("aria-hidden")).toBe("false");

		backend.apply(appLaunchFrame(1, 0, false));
		expect(host.hidden).toBe(true);
		expect(host.style.pointerEvents).toBe("none");
		expect(element.getAttribute("aria-hidden")).toBe("true");
	});

	it("removes only the owned subtree after the terminal desktop frame", () => {
		const { backend, element, host, slot } = createHarness();
		backend.mount(slot);
		backend.apply(appLaunchFrame(0, 0, true));
		backend.unmount(slot);

		expect(element.parentElement).toBeNull();
		expect(host.hidden).toBe(true);
		expect(host.style.pointerEvents).toBe("none");
		expect(host.dataset.appId).toBeUndefined();
		expect(host.dataset.appLaunchPhase).toBeUndefined();
	});

	it("cleans up an active surface idempotently on destruction", () => {
		const { backend, element, host, slot } = createHarness();
		backend.mount(slot);
		backend.destroy();
		backend.destroy();

		expect(element.parentElement).toBeNull();
		expect(host.hidden).toBe(true);
	});
});
