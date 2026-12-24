import type { AppLaunchFrame } from "../animation/appLaunch";

/** A real HTML subtree that represents one launched application. */
export interface AppSurfaceSlot {
	readonly appId: string;
	readonly element: HTMLElement;
}

/**
 * Narrow rendering seam between app-launch motion and a live HTML surface.
 *
 * Source boundary: Smartisan OS 3.7.5
 * `IconCellShoter.getIconCellShot(ComponentName, Surface, boolean, int)` renders
 * Launcher-owned cell geometry into a Surface supplied by WindowManager, while
 * `IconCellShotInfo` reports geometry separately. The Web port keeps the same
 * ownership split: launch state never owns DOM/CSS/Pixi details.
 *
 * The current implementation mounts the element as a DOM overlay and keeps it
 * hidden behind the WebGL transition until the stable application endpoint.
 * The next adapter step can apply CSS matrix3d continuously without changing
 * this ownership seam. The same contract also permits a future
 * HTML-in-Canvas backend to mount the element below a `layoutsubtree` canvas
 * and upload it through the proposal's WebGL `texElementImage2D` path.
 */
export interface AppSurfaceBackend {
	mount(slot: AppSurfaceSlot): void;
	apply(frame: Readonly<AppLaunchFrame>): void;
	unmount(slot: AppSurfaceSlot): void;
	destroy(): void;
}
