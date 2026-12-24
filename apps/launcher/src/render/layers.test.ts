import { Container } from "pixi.js";
import { describe, expect, it } from "vitest";
import { desktopPageRenderQueue, RENDER_QUEUE, spatialOrder } from "./layers";

describe("scene layer ownership", () => {
	it("keeps pages above the dock and transient Dock Cells above every page queue", () => {
		expect(RENDER_QUEUE.background).toBeLessThan(RENDER_QUEUE.dock);
		expect(RENDER_QUEUE.background).toBeLessThan(RENDER_QUEUE.pageSurfaceShadows);
		expect(RENDER_QUEUE.pageSurfaceShadows).toBeLessThan(RENDER_QUEUE.dock);
		expect(RENDER_QUEUE.dock).toBeLessThan(RENDER_QUEUE.pages);
		expect(RENDER_QUEUE.pages).toBeLessThan(RENDER_QUEUE.dots);
		expect(RENDER_QUEUE.dots).toBeLessThan(RENDER_QUEUE.systemBars);
		expect(RENDER_QUEUE.pages).toBeLessThan(RENDER_QUEUE.drag);
		expect(RENDER_QUEUE.pages).toBeLessThan(RENDER_QUEUE.dockReplacement);
		expect(RENDER_QUEUE.pageMotionPages).toBeLessThan(RENDER_QUEUE.dockReplacement);
		expect(RENDER_QUEUE.unlockPages).toBeLessThan(RENDER_QUEUE.dockReplacement);
		expect(RENDER_QUEUE.dockReplacement).toBeLessThan(RENDER_QUEUE.drag);
		expect(RENDER_QUEUE.dockReplacement).toBeLessThan(RENDER_QUEUE.trashOverlay);
		expect(RENDER_QUEUE.trashOverlay).toBeLessThan(RENDER_QUEUE.drag);
		expect(RENDER_QUEUE.drag).toBeLessThan(RENDER_QUEUE.folder);
		expect(RENDER_QUEUE.folder).toBeLessThan(RENDER_QUEUE.appLaunch);
	});

	it("raises projective overflow and unlocking pages without crossing modal owners", () => {
		expect(desktopPageRenderQueue(false)).toBe(RENDER_QUEUE.pages);
		expect(desktopPageRenderQueue(false, true)).toBe(RENDER_QUEUE.pageMotionPages);
		expect(desktopPageRenderQueue(true)).toBe(RENDER_QUEUE.unlockPages);
		expect(desktopPageRenderQueue(true, true)).toBe(RENDER_QUEUE.unlockPages);
		expect(RENDER_QUEUE.systemBars).toBeLessThan(RENDER_QUEUE.unlockPages);
		expect(RENDER_QUEUE.systemBars).toBeLessThan(RENDER_QUEUE.pageMotionPages);
		expect(RENDER_QUEUE.pageMotionPages).toBeLessThan(RENDER_QUEUE.unlockPages);
		expect(RENDER_QUEUE.pageMotionPages).toBeLessThan(RENDER_QUEUE.drag);
		expect(RENDER_QUEUE.unlockPages).toBeLessThan(RENDER_QUEUE.drag);
	});

	it("sorts positive Z closer inside one painter queue", () => {
		expect(spatialOrder(60)).toBeGreaterThan(spatialOrder(0));
	});

	it("composites the held Cell above trash regardless of root insertion order", () => {
		const scene = new Container();
		scene.sortableChildren = true;
		const drag = new Container({ isRenderGroup: true });
		const trash = new Container();
		drag.zIndex = RENDER_QUEUE.drag;
		trash.zIndex = RENDER_QUEUE.trashOverlay;
		scene.addChild(drag, trash);

		scene.sortChildren();

		expect(scene.children).toEqual([trash, drag]);
	});
});
