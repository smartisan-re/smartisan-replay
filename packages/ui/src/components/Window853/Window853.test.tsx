import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WindowMountScope } from "../Window/WindowMountScope.tsx";
import { Window853 } from "./Window853.tsx";

let container: HTMLDivElement;
let desktop: HTMLDivElement;
let dispose: (() => void) | undefined;

function pointerEvent(type: string, init: PointerEventInit): PointerEvent {
	return new PointerEvent(type, { bubbles: true, cancelable: true, ...init });
}

function installPointerCapture(element: HTMLElement): void {
	element.setPointerCapture = vi.fn();
	element.hasPointerCapture = vi.fn(() => true);
	element.releasePointerCapture = vi.fn();
}

beforeEach(() => {
	container = document.createElement("div");
	desktop = document.createElement("div");
	document.body.append(container, desktop);
});

afterEach(() => {
	dispose?.();
	dispose = undefined;
	container.remove();
	desktop.remove();
});

describe("Window853", () => {
	it("preserves active drag and resize gestures when the window layer changes", async () => {
		const [zIndex, setZIndex] = createSignal(1);
		const [position, setPosition] = createSignal({ x: 10, y: 20 });
		const [size, setSize] = createSignal({ inline: 320, block: 240 });

		dispose = render(
			() => (
				<WindowMountScope container={desktop}>
					<Window853
						open
						onOpenChange={() => {}}
						size={size()}
						onSizeChange={setSize}
						position={position()}
						onPositionChange={setPosition}
						positionerProps={{ style: { "z-index": zIndex() } }}
						popupProps={{ onFocusIn: () => setZIndex(2) }}
						dragRegionProps={{ id: "drag-region" }}
					>
						Application
					</Window853>
				</WindowMountScope>
			),
			container,
		);
		await Promise.resolve();

		const dragRegion = desktop.querySelector<HTMLElement>("#drag-region");
		if (!dragRegion) throw new Error("Drag region did not render");
		installPointerCapture(dragRegion);
		dragRegion.dispatchEvent(
			pointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 80 }),
		);
		await Promise.resolve();

		expect(desktop.querySelector("#drag-region")).toBe(dragRegion);
		dragRegion.dispatchEvent(
			pointerEvent("pointermove", { pointerId: 1, clientX: 135, clientY: 95 }),
		);
		expect(position()).toEqual({ x: 45, y: 35 });
		dragRegion.dispatchEvent(pointerEvent("pointerup", { pointerId: 1 }));

		const resizeHandle = desktop.querySelector<HTMLElement>("[data-edge=se]");
		if (!resizeHandle) throw new Error("Resize handle did not render");
		installPointerCapture(resizeHandle);
		setZIndex(1);
		resizeHandle.dispatchEvent(
			pointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 320, clientY: 240 }),
		);
		setZIndex(2);
		await Promise.resolve();

		expect(desktop.querySelector("[data-edge=se]")).toBe(resizeHandle);
		resizeHandle.dispatchEvent(
			pointerEvent("pointermove", { pointerId: 2, clientX: 360, clientY: 270 }),
		);
		expect(size()).toEqual({ inline: 360, block: 270 });
		resizeHandle.dispatchEvent(pointerEvent("pointerup", { pointerId: 2 }));
	});

	it("keeps application content mounted when reactive part props change", async () => {
		const [zIndex, setZIndex] = createSignal(1);
		let mountCount = 0;

		function Application() {
			mountCount += 1;
			return <div data-testid="stable-application">Application</div>;
		}

		dispose = render(
			() => (
				<WindowMountScope container={desktop}>
					<Window853
						open
						onOpenChange={() => {}}
						size={{ inline: 320, block: 240 }}
						onSizeChange={() => {}}
						position={{ x: 12, y: 24 }}
						onPositionChange={() => {}}
						positionerProps={{ style: { "z-index": zIndex() } }}
						withBar={false}
						withResizer={false}
					>
						<Application />
					</Window853>
				</WindowMountScope>
			),
			container,
		);
		await Promise.resolve();

		const application = desktop.querySelector("[data-testid=stable-application]");
		setZIndex(2);
		await Promise.resolve();

		expect(mountCount).toBe(1);
		expect(desktop.querySelector("[data-testid=stable-application]")).toBe(application);
		expect(desktop.querySelector<HTMLElement>("[style*='z-index']")?.style.zIndex).toBe("2");
	});

	it("renders a complete window and configures optional buttons through props", async () => {
		const onOpenChange = vi.fn();
		const onMoreClick = vi.fn((event: MouseEvent) => event.preventDefault());
		dispose = render(
			() => (
				<WindowMountScope container={desktop}>
					<Window853
						open
						onOpenChange={onOpenChange}
						size={{ inline: 320, block: 240 }}
						onSizeChange={() => {}}
						position={{ x: 12, y: 24 }}
						onPositionChange={() => {}}
						title="Test window"
						withFullscreenButton={false}
						withMoreButton
						moreButtonProps={{ "aria-label": "Window menu", onClick: onMoreClick }}
						withMinimizeButton={false}
						withMaximizeButton={false}
						withCloseButton
						closeButtonProps={{ "aria-label": "Close window" }}
						withResizer={false}
						popupProps={{ variant: "dark" }}
					>
						<div data-testid="application">Application</div>
						<Window853.MoreMenuPortal>
							<Window853.Menu.Item>Action</Window853.Menu.Item>
						</Window853.MoreMenuPortal>
					</Window853>
				</WindowMountScope>
			),
			container,
		);
		await Promise.resolve();

		expect(desktop.querySelector('[tabindex="-1"]')).not.toBeNull();
		expect(
			desktop.querySelector("[data-window-overlay-scope] [data-testid=application]"),
		).not.toBeNull();
		expect(desktop.textContent).toContain("Test window");
		expect(desktop.querySelectorAll("button")).toHaveLength(2);

		desktop.querySelector<HTMLButtonElement>('[aria-label="Window menu"]')?.click();
		expect(onMoreClick).toHaveBeenCalledOnce();

		desktop.querySelector<HTMLButtonElement>('[aria-label="Close window"]')?.click();
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});
});
