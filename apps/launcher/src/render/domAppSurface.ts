import type { AppLaunchFrame } from "../animation/appLaunch";
import type { AppSurfaceBackend, AppSurfaceSlot } from "./appSurface";

/**
 * Mounts the live application subtree above the WebGL scene without owning it.
 *
 * Geometry is deliberately absent at this layer. During the current WebGL
 * hand-off stage, the mounted DOM remains hidden while the captured Cell and a
 * white WebGL back face move; only the stable app endpoint exposes the real
 * subtree. The next stage will apply the same frame continuously to DOM.
 */
export class DomAppSurfaceBackend implements AppSurfaceBackend {
	private readonly host: HTMLElement;
	private activeSlot: AppSurfaceSlot | undefined;
	private destroyed = false;

	constructor(host: HTMLElement) {
		this.host = host;
		this.resetHost();
	}

	mount(slot: AppSurfaceSlot) {
		this.assertAlive();
		if (this.activeSlot) throw new Error("An application surface is already mounted");
		this.host.append(slot.element);
		this.activeSlot = slot;
		this.host.dataset.appId = slot.appId;
	}

	apply(frame: Readonly<AppLaunchFrame>) {
		this.assertAlive();
		const slot = this.activeSlot;
		if (!slot) throw new Error("Cannot apply an app-launch frame without a mounted surface");
		this.host.dataset.appLaunchPhase = frame.phase;
		this.host.hidden = !frame.surfaceInteractive;
		this.host.style.pointerEvents = frame.surfaceInteractive ? "auto" : "none";
		slot.element.setAttribute("aria-hidden", String(!frame.surfaceInteractive));
	}

	unmount(slot: AppSurfaceSlot) {
		this.assertAlive();
		if (this.activeSlot !== slot) throw new Error("Cannot unmount a non-active app surface");
		if (slot.element.parentElement === this.host) slot.element.remove();
		this.activeSlot = undefined;
		this.resetHost();
	}

	destroy() {
		if (this.destroyed) return;
		this.destroyed = true;
		if (this.activeSlot?.element.parentElement === this.host) this.activeSlot.element.remove();
		this.activeSlot = undefined;
		this.resetHost();
	}

	private resetHost() {
		this.host.hidden = true;
		this.host.style.pointerEvents = "none";
		delete this.host.dataset.appId;
		delete this.host.dataset.appLaunchPhase;
	}

	private assertAlive() {
		if (this.destroyed) throw new Error("DomAppSurfaceBackend has been destroyed");
	}
}
