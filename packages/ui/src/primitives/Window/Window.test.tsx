import { createSignal, Show } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextMenu } from "../ContextMenu/index.ts";
import { Dialog } from "../Dialog/index.ts";
import { Menu } from "../Menu/index.ts";
import { Popover } from "../Popover/index.ts";
import { Window } from "./index.ts";

let container: HTMLDivElement;
let dispose: (() => void) | undefined;

beforeEach(() => {
	container = document.createElement("div");
	document.body.append(container);
});

afterEach(() => {
	dispose?.();
	dispose = undefined;
	container.remove();
	delete document.documentElement.dataset.windowDragging;
	delete document.documentElement.dataset.windowResizing;
	vi.restoreAllMocks();
});

async function flushMicrotasks() {
	await Promise.resolve();
	await Promise.resolve();
}

function installControlledAnimationFrames() {
	let nextId = 1;
	const callbacks = new Map<number, FrameRequestCallback>();

	vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => {
		const id = nextId++;
		callbacks.set(id, callback);
		return id;
	});
	vi.spyOn(window, "cancelAnimationFrame").mockImplementation((id) => {
		callbacks.delete(id);
	});

	return () => {
		const pending = [...callbacks.values()];
		callbacks.clear();
		for (const callback of pending) callback(performance.now());
	};
}

function createPendingTransition() {
	let playState: AnimationPlayState = "running";
	let resolveFinished: (() => void) | undefined;
	const finished = new Promise<void>((resolve) => {
		resolveFinished = resolve;
	});
	const animation = {
		transitionProperty: "opacity",
		get playState() {
			return playState;
		},
		finished,
	} as unknown as Animation;

	return {
		animation,
		finish() {
			playState = "finished";
			resolveFinished?.();
		},
	};
}

function pointerEvent(type: string, init: PointerEventInit): PointerEvent {
	return new PointerEvent(type, { bubbles: true, cancelable: true, ...init });
}

function installPointerCapture(element: HTMLElement): void {
	element.setPointerCapture = vi.fn();
	element.hasPointerCapture = vi.fn(() => true);
	element.releasePointerCapture = vi.fn();
}

function buttonWithText(text: string): HTMLButtonElement | undefined {
	return Array.from(document.querySelectorAll("button")).find(
		(button) => button.textContent === text,
	);
}

function mountWindow() {
	const [open, setOpen] = createSignal(true);
	const [size, setSize] = createSignal({ inline: 300, block: 240 });
	const [position, setPosition] = createSignal({ x: 10, y: 20 });
	const onOpenChange = vi.fn(setOpen);
	const onSizeChange = vi.fn(setSize);
	const onPositionChange = vi.fn(setPosition);

	dispose = render(
		() => (
			<Window.Root
				open={open()}
				onOpenChange={onOpenChange}
				size={size()}
				onSizeChange={onSizeChange}
				position={position()}
				onPositionChange={onPositionChange}
			>
				<Window.Positioner data-testid="positioner">
					<Window.Popup data-testid="popup">
						<Window.DragRegion data-testid="drag" />
						<Window.ResizeHandle edge="e" data-testid="resize" />
						<Window.Viewport>Content</Window.Viewport>
						<Window.Close>Close</Window.Close>
					</Window.Popup>
				</Window.Positioner>
			</Window.Root>
		),
		container,
	);

	return { onOpenChange, onSizeChange, onPositionChange };
}

describe("Window", () => {
	it("owns activation and layer ordering for managed windows", async () => {
		const [unrelatedValue, setUnrelatedValue] = createSignal(0);
		const activeWindowChanges = vi.fn(() => unrelatedValue());
		dispose = render(
			() => (
				<Window.Manager baseLayer={10} onActiveWindowChange={activeWindowChanges}>
					<Window.Stage>
						<Window.Root
							id="first"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 0, y: 0 }}
							onPositionChange={() => {}}
						>
							<Window.Portal>
								<Window.Positioner data-testid="first-positioner">
									<Window.Popup data-testid="first-popup">First</Window.Popup>
								</Window.Positioner>
							</Window.Portal>
						</Window.Root>
						<Window.Root
							id="second"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 20, y: 20 }}
							onPositionChange={() => {}}
						>
							<Window.Portal>
								<Window.Positioner data-testid="second-positioner">
									<Window.Popup data-testid="second-popup">Second</Window.Popup>
								</Window.Positioner>
							</Window.Portal>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		await Promise.resolve();

		const firstPositioner = container.querySelector<HTMLElement>("[data-testid=first-positioner]");
		const secondPositioner = container.querySelector<HTMLElement>(
			"[data-testid=second-positioner]",
		);
		expect(firstPositioner?.style.zIndex).toBe("10");
		expect(secondPositioner?.style.zIndex).toBe("11");
		expect(container.querySelector("[data-testid=second-popup]")?.hasAttribute("data-active")).toBe(
			true,
		);
		expect(activeWindowChanges).toHaveBeenLastCalledWith("second");

		container
			.querySelector<HTMLElement>("[data-testid=first-popup]")
			?.dispatchEvent(pointerEvent("pointerdown", { button: 0, pointerId: 1 }));

		expect(firstPositioner?.style.zIndex).toBe("11");
		expect(secondPositioner?.style.zIndex).toBe("10");
		expect(container.querySelector("[data-testid=first-popup]")?.hasAttribute("data-active")).toBe(
			true,
		);
		expect(activeWindowChanges).toHaveBeenLastCalledWith("first");

		const callCount = activeWindowChanges.mock.calls.length;
		setUnrelatedValue(1);
		await Promise.resolve();
		expect(activeWindowChanges).toHaveBeenCalledTimes(callCount);
	});

	it("keeps the active window on its layer while it minimizes", async () => {
		installControlledAnimationFrames();
		const minimizingTransition = createPendingTransition();
		dispose = render(
			() => (
				<Window.Manager baseLayer={10}>
					<Window.Stage>
						<Window.Root
							id="first"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 0, y: 0 }}
							onPositionChange={() => {}}
						>
							<Window.Portal>
								<Window.Positioner data-testid="first-positioner">
									<Window.Popup data-testid="first-popup">First</Window.Popup>
								</Window.Positioner>
							</Window.Portal>
						</Window.Root>
						<Window.Root
							id="second"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 20, y: 20 }}
							onPositionChange={() => {}}
						>
							<Window.Portal>
								<Window.Positioner
									data-testid="second-positioner"
									ref={(element) => {
										element.getAnimations = () => [minimizingTransition.animation];
									}}
								>
									<Window.Popup data-testid="second-popup">
										<Window.Minimize>Minimize second</Window.Minimize>
									</Window.Popup>
								</Window.Positioner>
							</Window.Portal>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		await flushMicrotasks();

		const firstPositioner = container.querySelector<HTMLElement>("[data-testid=first-positioner]");
		const secondPositioner = container.querySelector<HTMLElement>(
			"[data-testid=second-positioner]",
		);
		buttonWithText("Minimize second")?.click();
		await flushMicrotasks();

		expect(firstPositioner?.style.zIndex).toBe("10");
		expect(secondPositioner?.style.zIndex).toBe("11");
		expect(secondPositioner?.dataset.visibility).toBe("minimized");
		expect(container.querySelector("[data-testid=first-popup]")?.hasAttribute("data-active")).toBe(
			true,
		);
	});

	it("does not activate an inactive window through its close or minimize controls", async () => {
		installControlledAnimationFrames();
		const minimizingTransition = createPendingTransition();
		const onFirstOpenChange = vi.fn();
		dispose = render(
			() => (
				<Window.Manager baseLayer={10}>
					<Window.Stage>
						<Window.Root
							id="first"
							open
							onOpenChange={onFirstOpenChange}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 0, y: 0 }}
							onPositionChange={() => {}}
						>
							<Window.Portal>
								<Window.Positioner
									data-testid="first-positioner"
									ref={(element) => {
										element.getAnimations = () => [minimizingTransition.animation];
									}}
								>
									<Window.Popup data-testid="first-popup">
										<Window.Close>Close first</Window.Close>
										<Window.Minimize>Minimize first</Window.Minimize>
									</Window.Popup>
								</Window.Positioner>
							</Window.Portal>
						</Window.Root>
						<Window.Root
							id="second"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 20, y: 20 }}
							onPositionChange={() => {}}
						>
							<Window.Portal>
								<Window.Positioner data-testid="second-positioner">
									<Window.Popup data-testid="second-popup">
										<input data-testid="second-editor" />
									</Window.Popup>
								</Window.Positioner>
							</Window.Portal>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		await flushMicrotasks();

		const firstPositioner = container.querySelector<HTMLElement>("[data-testid=first-positioner]");
		const secondPositioner = container.querySelector<HTMLElement>(
			"[data-testid=second-positioner]",
		);
		const secondPopup = container.querySelector<HTMLElement>("[data-testid=second-popup]");
		const secondEditor = container.querySelector<HTMLInputElement>("[data-testid=second-editor]");
		secondEditor?.focus();
		expect(document.activeElement).toBe(secondEditor);

		const close = buttonWithText("Close first");
		const closePointerDown = pointerEvent("pointerdown", {
			button: 0,
			pointerId: 1,
			pointerType: "mouse",
		});
		close?.dispatchEvent(closePointerDown);

		expect(closePointerDown.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(secondEditor);
		expect(firstPositioner?.style.zIndex).toBe("10");
		expect(secondPositioner?.style.zIndex).toBe("11");
		expect(secondPopup?.hasAttribute("data-active")).toBe(true);
		close?.click();
		expect(onFirstOpenChange).toHaveBeenCalledWith(false);
		expect(secondPopup?.hasAttribute("data-active")).toBe(true);

		const minimize = buttonWithText("Minimize first");
		const minimizePointerDown = pointerEvent("pointerdown", {
			button: 0,
			pointerId: 2,
			pointerType: "mouse",
		});
		minimize?.dispatchEvent(minimizePointerDown);
		expect(minimizePointerDown.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(secondEditor);
		expect(firstPositioner?.style.zIndex).toBe("10");
		expect(secondPositioner?.style.zIndex).toBe("11");
		expect(secondPopup?.hasAttribute("data-active")).toBe(true);

		minimize?.click();
		await flushMicrotasks();
		expect(document.activeElement).toBe(secondEditor);
		expect(firstPositioner?.style.zIndex).toBe("10");
		expect(secondPositioner?.style.zIndex).toBe("11");
		expect(secondPopup?.hasAttribute("data-active")).toBe(true);
	});

	it("derives maximized and fullscreen geometry without overwriting normal geometry", async () => {
		dispose = render(
			() => (
				<Window.Manager>
					<Window.Stage
						ref={(element) => {
							element.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 800);
						}}
					>
						<Window.WorkArea
							ref={(element) => {
								element.getBoundingClientRect = () => new DOMRect(25, 15, 900, 700);
							}}
						/>
						<Window.Root
							id="geometry"
							open
							onOpenChange={() => {}}
							size={{ inline: 320, block: 240 }}
							onSizeChange={() => {}}
							position={{ x: 40, y: 50 }}
							onPositionChange={() => {}}
						>
							<Window.Portal>
								<Window.Positioner data-testid="geometry-positioner">
									<Window.Popup>
										<Window.Maximize>Maximize</Window.Maximize>
										<Window.Fullscreen>Fullscreen</Window.Fullscreen>
									</Window.Popup>
								</Window.Positioner>
							</Window.Portal>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		window.dispatchEvent(new Event("resize"));
		await Promise.resolve();

		const positioner = container.querySelector<HTMLElement>("[data-testid=geometry-positioner]");
		expect(positioner?.style.transform).toBe("translate3d(40px, 50px, 0)");
		buttonWithText("Maximize")?.click();
		expect(positioner?.style.transform).toBe("translate3d(25px, 15px, 0)");
		expect(positioner?.style.inlineSize).toBe("900px");
		expect(positioner?.style.blockSize).toBe("700px");

		buttonWithText("Fullscreen")?.click();
		expect(positioner?.style.transform).toBe("translate3d(0px, 0px, 0)");
		expect(positioner?.style.inlineSize).toBe("1000px");
		expect(positioner?.style.blockSize).toBe("800px");

		buttonWithText("Fullscreen")?.click();
		buttonWithText("Maximize")?.click();
		expect(positioner?.style.transform).toBe("translate3d(40px, 50px, 0)");
		expect(positioner?.style.inlineSize).toBe("320px");
		expect(positioner?.style.blockSize).toBe("240px");
	});

	it("publishes fullscreen exit state before committing windowed geometry", async () => {
		const runAnimationFrame = installControlledAnimationFrames();
		let transition = createPendingTransition();
		dispose = render(
			() => (
				<Window.Manager>
					<Window.Stage
						ref={(element) => {
							element.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 800);
						}}
					>
						<Window.Root
							id="staged-geometry"
							open
							onOpenChange={() => {}}
							size={{ inline: 320, block: 240 }}
							onSizeChange={() => {}}
							position={{ x: 40, y: 50 }}
							onPositionChange={() => {}}
						>
							<Window.Positioner
								data-testid="staged-positioner"
								ref={(element) => {
									element.getAnimations = () => [transition.animation];
								}}
							>
								<Window.Popup>
									<Window.Fullscreen>Toggle staged fullscreen</Window.Fullscreen>
								</Window.Popup>
							</Window.Positioner>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		window.dispatchEvent(new Event("resize"));
		await flushMicrotasks();

		const positioner = container.querySelector<HTMLElement>("[data-testid=staged-positioner]");
		buttonWithText("Toggle staged fullscreen")?.click();
		runAnimationFrame();
		runAnimationFrame();
		transition.finish();
		await flushMicrotasks();
		expect(positioner?.style.transform).toBe("translate3d(0px, 0px, 0)");
		expect(positioner?.style.inlineSize).toBe("1000px");

		transition = createPendingTransition();
		buttonWithText("Toggle staged fullscreen")?.click();
		expect(positioner?.dataset.presentation).toBe("windowed");
		expect(positioner?.hasAttribute("data-presentation-transitioning")).toBe(true);
		expect(positioner?.style.transform).toBe("translate3d(0px, 0px, 0)");
		expect(positioner?.style.inlineSize).toBe("1000px");

		runAnimationFrame();
		expect(positioner?.style.transform).toBe("translate3d(40px, 50px, 0)");
		expect(positioner?.style.inlineSize).toBe("320px");
	});

	it("observes CSS transitions for window state completion", async () => {
		const runAnimationFrame = installControlledAnimationFrames();
		const onPlacementChangeComplete = vi.fn();
		let currentTransition: ReturnType<typeof createPendingTransition> | undefined;

		dispose = render(
			() => (
				<Window.Root
					open
					onOpenChange={() => {}}
					onPlacementChangeComplete={onPlacementChangeComplete}
					size={{ inline: 320, block: 240 }}
					onSizeChange={() => {}}
					position={{ x: 40, y: 50 }}
					onPositionChange={() => {}}
				>
					<Window.Positioner
						data-testid="transition-positioner"
						ref={(element) => {
							element.getAnimations = () =>
								currentTransition ? [currentTransition.animation] : [];
						}}
					>
						<Window.Popup data-testid="transition-popup">
							<Window.Maximize>Toggle maximize</Window.Maximize>
						</Window.Popup>
					</Window.Positioner>
				</Window.Root>
			),
			container,
		);

		const positioner = container.querySelector<HTMLElement>("[data-testid=transition-positioner]");
		const popup = container.querySelector<HTMLElement>("[data-testid=transition-popup]");
		currentTransition = createPendingTransition();
		buttonWithText("Toggle maximize")?.click();
		expect(positioner?.hasAttribute("data-transitioning")).toBe(true);
		expect(positioner?.hasAttribute("data-placement-transitioning")).toBe(true);
		expect(popup?.hasAttribute("data-placement-transitioning")).toBe(true);
		expect(onPlacementChangeComplete).not.toHaveBeenCalled();

		runAnimationFrame();
		runAnimationFrame();
		currentTransition.finish();
		await flushMicrotasks();

		expect(positioner?.hasAttribute("data-transitioning")).toBe(false);
		expect(positioner?.hasAttribute("data-placement-transitioning")).toBe(false);
		expect(onPlacementChangeComplete).toHaveBeenCalledOnce();
		expect(onPlacementChangeComplete).toHaveBeenCalledWith("maximized");
	});

	it("reports only the latest target when a state transition reverses", async () => {
		const runAnimationFrame = installControlledAnimationFrames();
		const onPlacementChangeComplete = vi.fn();
		let currentTransition: ReturnType<typeof createPendingTransition> | undefined;

		dispose = render(
			() => (
				<Window.Root
					open
					onOpenChange={() => {}}
					onPlacementChangeComplete={onPlacementChangeComplete}
					size={{ inline: 320, block: 240 }}
					onSizeChange={() => {}}
					position={{ x: 40, y: 50 }}
					onPositionChange={() => {}}
				>
					<Window.Positioner
						ref={(element) => {
							element.getAnimations = () =>
								currentTransition ? [currentTransition.animation] : [];
						}}
					>
						<Window.Popup>
							<Window.Maximize>Reverse maximize</Window.Maximize>
						</Window.Popup>
					</Window.Positioner>
				</Window.Root>
			),
			container,
		);

		const entering = createPendingTransition();
		currentTransition = entering;
		buttonWithText("Reverse maximize")?.click();
		runAnimationFrame();
		runAnimationFrame();

		const exiting = createPendingTransition();
		currentTransition = exiting;
		buttonWithText("Reverse maximize")?.click();
		runAnimationFrame();
		runAnimationFrame();
		entering.finish();
		await flushMicrotasks();
		expect(onPlacementChangeComplete).not.toHaveBeenCalled();

		exiting.finish();
		await flushMicrotasks();
		expect(onPlacementChangeComplete).toHaveBeenCalledOnce();
		expect(onPlacementChangeComplete).toHaveBeenCalledWith("normal");
	});

	it("completes a state change when no CSS transition is defined", async () => {
		const runAnimationFrame = installControlledAnimationFrames();
		const onVisibilityChangeComplete = vi.fn();

		dispose = render(
			() => (
				<Window.Root
					open
					onOpenChange={() => {}}
					onVisibilityChangeComplete={onVisibilityChangeComplete}
					size={{ inline: 320, block: 240 }}
					onSizeChange={() => {}}
					position={{ x: 40, y: 50 }}
					onPositionChange={() => {}}
				>
					<Window.Positioner
						data-testid="unanimated-positioner"
						ref={(element) => {
							element.getAnimations = () => [];
						}}
					>
						<Window.Popup>
							<Window.Minimize>Unanimated minimize</Window.Minimize>
						</Window.Popup>
					</Window.Positioner>
				</Window.Root>
			),
			container,
		);

		const positioner = container.querySelector<HTMLElement>("[data-testid=unanimated-positioner]");
		buttonWithText("Unanimated minimize")?.click();
		expect(positioner?.hasAttribute("data-visibility-transitioning")).toBe(true);
		runAnimationFrame();
		expect(positioner?.hasAttribute("data-transitioning")).toBe(true);
		runAnimationFrame();
		expect(positioner?.hasAttribute("data-transitioning")).toBe(false);
		expect(onVisibilityChangeComplete).toHaveBeenCalledWith("minimized");
	});

	it("makes fullscreen exclusive within a manager and releases isolation before exit", async () => {
		const fullscreenChanges = vi.fn();
		dispose = render(
			() => (
				<Window.Manager onFullscreenChange={fullscreenChanges}>
					<Window.Stage data-testid="stage">
						<Window.FullscreenInert data-testid="desktop-content">
							<button>Desktop file</button>
						</Window.FullscreenInert>
						<Window.ExitFullscreen>Exit fullscreen</Window.ExitFullscreen>
						<Window.Root
							id="first"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 0, y: 0 }}
							onPositionChange={() => {}}
						>
							<Window.Positioner data-testid="first-positioner">
								<Window.Popup>
									<Window.Fullscreen>Fullscreen first</Window.Fullscreen>
									<Window.Minimize>Minimize first</Window.Minimize>
								</Window.Popup>
							</Window.Positioner>
						</Window.Root>
						<Window.Root
							id="second"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 20, y: 20 }}
							onPositionChange={() => {}}
						>
							<Window.Positioner data-testid="second-positioner">
								<Window.Popup>
									<Window.Fullscreen>Fullscreen second</Window.Fullscreen>
								</Window.Popup>
							</Window.Positioner>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		await flushMicrotasks();

		buttonWithText("Fullscreen first")?.click();
		await flushMicrotasks();
		const stage = container.querySelector<HTMLElement>("[data-testid=stage]");
		const first = container.querySelector<HTMLElement>("[data-testid=first-positioner]");
		const second = container.querySelector<HTMLElement>("[data-testid=second-positioner]");
		const desktopContent = container.querySelector<HTMLElement>("[data-testid=desktop-content]");
		expect(stage?.hasAttribute("data-window-fullscreen")).toBe(true);
		expect(first?.inert).toBe(false);
		expect(second?.inert).toBe(true);
		expect(desktopContent?.inert).toBe(true);
		expect(buttonWithText("Minimize first")?.disabled).toBe(true);
		buttonWithText("Minimize first")?.click();
		expect(first?.dataset.visibility).toBe("visible");

		buttonWithText("Fullscreen second")?.click();
		await flushMicrotasks();
		expect(first?.dataset.presentation).toBe("windowed");
		expect(second?.dataset.presentation).toBe("fullscreen");
		expect(stage?.hasAttribute("data-window-fullscreen")).toBe(true);

		buttonWithText("Exit fullscreen")?.click();
		expect(second?.dataset.presentation).toBe("windowed");
		expect(second?.inert).toBe(false);
		expect(desktopContent?.inert).toBe(false);
		expect(stage?.hasAttribute("data-window-fullscreen")).toBe(false);
		expect(fullscreenChanges).toHaveBeenLastCalledWith(false);
		expect(fullscreenChanges.mock.calls).toEqual([[true], [false]]);
	});

	it("lets a controlled fullscreen request reclaim exclusive ownership", async () => {
		const [secondPresentation, setSecondPresentation] =
			createSignal<Window.Root.Presentation>("windowed");
		const onFirstPresentationChange = vi.fn();
		dispose = render(
			() => (
				<Window.Manager>
					<Window.Stage>
						<Window.Root
							id="first"
							open
							onOpenChange={() => {}}
							presentation="fullscreen"
							onPresentationChange={onFirstPresentationChange}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 0, y: 0 }}
							onPositionChange={() => {}}
						>
							<Window.Positioner data-testid="controlled-first-positioner">
								<Window.Popup>
									<Window.Fullscreen>Reclaim first</Window.Fullscreen>
								</Window.Popup>
							</Window.Positioner>
						</Window.Root>
						<Window.Root
							id="second"
							open
							onOpenChange={() => {}}
							presentation={secondPresentation()}
							onPresentationChange={setSecondPresentation}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 20, y: 20 }}
							onPositionChange={() => {}}
						>
							<Window.Positioner data-testid="controlled-second-positioner">
								<Window.Popup>
									<Window.Fullscreen>Fullscreen second</Window.Fullscreen>
								</Window.Popup>
							</Window.Positioner>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		await flushMicrotasks();

		const first = container.querySelector<HTMLElement>("[data-testid=controlled-first-positioner]");
		const second = container.querySelector<HTMLElement>(
			"[data-testid=controlled-second-positioner]",
		);
		expect(first?.dataset.presentation).toBe("fullscreen");

		buttonWithText("Fullscreen second")?.click();
		await flushMicrotasks();
		expect(first?.dataset.presentation).toBe("windowed");
		expect(second?.dataset.presentation).toBe("fullscreen");
		expect(onFirstPresentationChange).toHaveBeenCalledWith("windowed");

		buttonWithText("Reclaim first")?.click();
		await flushMicrotasks();
		expect(first?.dataset.presentation).toBe("fullscreen");
		expect(second?.dataset.presentation).toBe("windowed");
	});

	it("restores the last window content focus when entering and exiting fullscreen", async () => {
		dispose = render(
			() => (
				<Window.Manager>
					<Window.Stage>
						<Window.ExitFullscreen>Exit fullscreen</Window.ExitFullscreen>
						<Window.Root
							id="editor"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 0, y: 0 }}
							onPositionChange={() => {}}
						>
							<Window.Positioner>
								<Window.Popup>
									<Window.Fullscreen>Enter fullscreen</Window.Fullscreen>
									<Window.OverlayScope>
										<Window.Viewport>
											<input data-testid="fullscreen-editor" />
										</Window.Viewport>
									</Window.OverlayScope>
								</Window.Popup>
							</Window.Positioner>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		await flushMicrotasks();

		const editor = container.querySelector<HTMLInputElement>("[data-testid=fullscreen-editor]");
		const enter = buttonWithText("Enter fullscreen");
		const exit = buttonWithText("Exit fullscreen");
		editor?.focus();
		enter?.focus();
		enter?.click();
		await flushMicrotasks();
		expect(document.activeElement).toBe(editor);

		exit?.focus();
		exit?.click();
		await flushMicrotasks();
		expect(document.activeElement).toBe(editor);
	});

	it("keeps restored and newly available windows inert while fullscreen remains active", async () => {
		const [showThird, setShowThird] = createSignal(false);
		dispose = render(
			() => (
				<Window.Manager>
					<Window.Stage>
						<Window.MinimizeAnchor for="second">Open second</Window.MinimizeAnchor>
						<button type="button" onClick={() => setShowThird(true)}>
							Create third
						</button>
						<Window.Root
							id="first"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 0, y: 0 }}
							onPositionChange={() => {}}
						>
							<Window.Positioner data-testid="first-positioner">
								<Window.Popup data-testid="first-popup">
									<Window.Fullscreen>Fullscreen first</Window.Fullscreen>
								</Window.Popup>
							</Window.Positioner>
						</Window.Root>
						<Window.Root
							id="second"
							open
							onOpenChange={() => {}}
							size={{ inline: 200, block: 160 }}
							onSizeChange={() => {}}
							position={{ x: 20, y: 20 }}
							onPositionChange={() => {}}
						>
							<Window.Positioner data-testid="second-positioner">
								<Window.Popup data-testid="second-popup">Second</Window.Popup>
							</Window.Positioner>
						</Window.Root>
						<Show when={showThird()}>
							<Window.Root
								id="third"
								open
								onOpenChange={() => {}}
								size={{ inline: 200, block: 160 }}
								onSizeChange={() => {}}
								position={{ x: 40, y: 40 }}
								onPositionChange={() => {}}
							>
								<Window.Positioner data-testid="third-positioner">
									<Window.Popup>Third</Window.Popup>
								</Window.Positioner>
							</Window.Root>
						</Show>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		await flushMicrotasks();
		buttonWithText("Fullscreen first")?.click();
		await flushMicrotasks();

		const first = container.querySelector<HTMLElement>("[data-testid=first-positioner]");
		const second = container.querySelector<HTMLElement>("[data-testid=second-positioner]");
		container
			.querySelector<HTMLElement>("[data-testid=second-popup]")
			?.dispatchEvent(pointerEvent("pointerdown", { button: 0, pointerId: 1 }));
		expect(first?.dataset.presentation).toBe("fullscreen");
		expect(second?.inert).toBe(true);

		buttonWithText("Open second")?.click();
		await flushMicrotasks();
		expect(first?.dataset.presentation).toBe("fullscreen");
		expect(second?.inert).toBe(true);
		expect(container.querySelector("[data-testid=first-popup]")?.hasAttribute("data-active")).toBe(
			true,
		);

		buttonWithText("Create third")?.click();
		await flushMicrotasks();
		const third = container.querySelector<HTMLElement>("[data-testid=third-positioner]");
		expect(first?.dataset.presentation).toBe("fullscreen");
		expect(third?.inert).toBe(true);
		expect(container.querySelector("[data-testid=first-popup]")?.hasAttribute("data-active")).toBe(
			true,
		);
	});

	it("minimizes toward its anchor and restores through that anchor", async () => {
		dispose = render(
			() => (
				<Window.Manager>
					<Window.Stage
						ref={(element) => {
							element.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 800);
						}}
					>
						<Window.MinimizeAnchor
							for="minimizable"
							ref={(element) => {
								element.getBoundingClientRect = () => new DOMRect(400, 720, 48, 48);
							}}
						>
							Restore
						</Window.MinimizeAnchor>
						<Window.Root
							id="minimizable"
							open
							onOpenChange={() => {}}
							size={{ inline: 320, block: 240 }}
							onSizeChange={() => {}}
							position={{ x: 40, y: 50 }}
							onPositionChange={() => {}}
						>
							<Window.Portal>
								<Window.Positioner data-testid="minimize-positioner">
									<Window.Popup>
										<Window.Minimize>Minimize</Window.Minimize>
									</Window.Popup>
								</Window.Positioner>
							</Window.Portal>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		window.dispatchEvent(new Event("resize"));
		await Promise.resolve();

		const positioner = container.querySelector<HTMLElement>("[data-testid=minimize-positioner]");
		buttonWithText("Minimize")?.click();
		expect(positioner?.dataset.visibility).toBe("minimized");
		expect(positioner?.style.transform).toBe("translate3d(400px, 726px, 0) scale(0.15)");
		expect(positioner?.style.inlineSize).toBe("320px");
		expect(positioner?.style.blockSize).toBe("240px");
		expect(positioner?.style.opacity).toBe("");
		expect(positioner?.inert).toBe(true);
		expect(positioner?.getAttribute("aria-hidden")).toBe("true");

		buttonWithText("Restore")?.click();
		await Promise.resolve();
		expect(positioner?.dataset.visibility).toBe("visible");
		expect(positioner?.style.transform).toBe("translate3d(40px, 50px, 0)");
		expect(positioner?.style.inlineSize).toBe("320px");
	});

	it("aligns the content viewport rather than the outer frame to fullscreen Stage", async () => {
		const positionerRect = vi.fn(() => new DOMRect(140, 150, 320, 240));
		let viewportRect = new DOMRect(148, 180, 304, 202);
		const measureViewport = vi.fn(() => viewportRect);
		dispose = render(
			() => (
				<Window.Manager>
					<Window.Stage
						ref={(element) => {
							element.getBoundingClientRect = () => new DOMRect(100, 50, 1000, 800);
						}}
					>
						<Window.Root
							id="content-aligned-fullscreen"
							open
							onOpenChange={() => {}}
							size={{ inline: 320, block: 240 }}
							onSizeChange={() => {}}
							position={{ x: 40, y: 100 }}
							onPositionChange={() => {}}
						>
							<Window.Positioner
								data-testid="content-aligned-positioner"
								ref={(element) => {
									element.getBoundingClientRect = positionerRect;
								}}
							>
								<Window.Popup>
									<Window.Fullscreen>Fullscreen content</Window.Fullscreen>
									<Window.OverlayScope>
										<Window.Viewport
											ref={(element) => {
												element.getBoundingClientRect = measureViewport;
											}}
										/>
									</Window.OverlayScope>
								</Window.Popup>
							</Window.Positioner>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		window.dispatchEvent(new Event("resize"));
		await flushMicrotasks();

		const positioner = container.querySelector<HTMLElement>(
			"[data-testid=content-aligned-positioner]",
		);
		buttonWithText("Fullscreen content")?.click();
		await flushMicrotasks();
		expect(positioner?.style.transform).toBe("translate3d(-8px, -30px, 0)");
		expect(positioner?.style.inlineSize).toBe("1016px");
		expect(positioner?.style.blockSize).toBe("838px");
		expect(positionerRect).toHaveBeenCalledOnce();
		expect(measureViewport).toHaveBeenCalledOnce();

		buttonWithText("Fullscreen content")?.click();
		viewportRect = new DOMRect(152, 190, 296, 184);
		buttonWithText("Fullscreen content")?.click();
		await flushMicrotasks();
		expect(positioner?.style.transform).toBe("translate3d(-12px, -40px, 0)");
		expect(positioner?.style.inlineSize).toBe("1024px");
		expect(positioner?.style.blockSize).toBe("856px");
		expect(positionerRect).toHaveBeenCalledTimes(2);
		expect(measureViewport).toHaveBeenCalledTimes(2);
	});

	it("disables dragging and resizing outside normal windowed placement", () => {
		const [placement, setPlacement] = createSignal<Window.Root.Placement>("maximized");
		const onPositionChange = vi.fn();
		const onSizeChange = vi.fn();
		dispose = render(
			() => (
				<Window.Root
					open
					onOpenChange={() => {}}
					placement={placement()}
					onPlacementChange={setPlacement}
					size={{ inline: 300, block: 240 }}
					onSizeChange={onSizeChange}
					position={{ x: 10, y: 20 }}
					onPositionChange={onPositionChange}
				>
					<Window.Positioner>
						<Window.Popup>
							<Window.DragRegion data-testid="state-drag" />
							<Window.ResizeHandle data-testid="state-resize" edge="se" />
						</Window.Popup>
					</Window.Positioner>
				</Window.Root>
			),
			container,
		);
		const drag = container.querySelector<HTMLElement>("[data-testid=state-drag]");
		const resize = container.querySelector<HTMLElement>("[data-testid=state-resize]");
		if (!drag || !resize) throw new Error("Window controls did not render");
		installPointerCapture(drag);
		installPointerCapture(resize);

		drag.dispatchEvent(
			pointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 }),
		);
		drag.dispatchEvent(
			pointerEvent("pointermove", { button: 0, pointerId: 1, clientX: 140, clientY: 140 }),
		);
		resize.dispatchEvent(
			pointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 100, clientY: 100 }),
		);
		resize.dispatchEvent(
			pointerEvent("pointermove", { button: 0, pointerId: 2, clientX: 140, clientY: 140 }),
		);
		expect(onPositionChange).not.toHaveBeenCalled();
		expect(onSizeChange).not.toHaveBeenCalled();

		drag.dispatchEvent(new MouseEvent("dblclick", { bubbles: true, button: 0 }));
		expect(placement()).toBe("normal");
	});

	it("keeps window activity independent from DOM focus and requests activation from the popup", () => {
		const [active, setActive] = createSignal(false);
		const onActivate = vi.fn(() => setActive(true));

		dispose = render(
			() => (
				<>
					<button type="button" data-testid="outside-window">
						Outside window
					</button>
					<Window.Root
						open
						onOpenChange={() => {}}
						active={active()}
						onActivate={onActivate}
						size={{ inline: 300, block: 240 }}
						onSizeChange={() => {}}
						position={{ x: 0, y: 0 }}
						onPositionChange={() => {}}
					>
						<Window.Positioner>
							<Window.Popup data-testid="activity-popup">
								<button type="button" data-testid="window-action">
									Window action
								</button>
							</Window.Popup>
						</Window.Positioner>
					</Window.Root>
				</>
			),
			container,
		);

		const popup = container.querySelector<HTMLElement>("[data-testid=activity-popup]");
		expect(popup?.hasAttribute("data-active")).toBe(false);

		popup?.dispatchEvent(pointerEvent("pointerdown", { button: 0, pointerId: 1 }));
		expect(onActivate).toHaveBeenCalledOnce();
		expect(popup?.hasAttribute("data-active")).toBe(true);

		container.querySelector<HTMLButtonElement>("[data-testid=outside-window]")?.focus();
		expect(popup?.hasAttribute("data-active")).toBe(true);

		setActive(false);
		container.querySelector<HTMLButtonElement>("[data-testid=window-action]")?.focus();
		expect(onActivate).toHaveBeenCalledTimes(2);
		expect(popup?.hasAttribute("data-active")).toBe(true);
	});

	it("positions the window and closes through the controlled root", () => {
		const { onOpenChange } = mountWindow();
		const positioner = container.querySelector<HTMLElement>("[data-testid=positioner]");
		expect(positioner?.style.inlineSize).toBe("300px");
		expect(positioner?.style.blockSize).toBe("240px");
		expect(positioner?.style.transform).toBe("translate3d(10px, 20px, 0)");

		container.querySelector<HTMLButtonElement>("button")?.click();
		expect(onOpenChange).toHaveBeenCalledWith(false);
		expect(container.querySelector("[data-testid=positioner]")).toBeNull();
	});

	it("moves the window from a drag region and focuses its popup", () => {
		const { onPositionChange } = mountWindow();
		const dragRegion = container.querySelector<HTMLElement>("[data-testid=drag]");
		const popup = container.querySelector<HTMLElement>("[data-testid=popup]");
		if (!dragRegion || !popup) throw new Error("Window did not render");
		installPointerCapture(dragRegion);

		dragRegion.dispatchEvent(
			pointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 80 }),
		);
		dragRegion.dispatchEvent(
			pointerEvent("pointermove", { pointerId: 1, clientX: 135, clientY: 95 }),
		);

		expect(document.activeElement).toBe(popup);
		expect(onPositionChange).toHaveBeenLastCalledWith({ x: 45, y: 35 });
		expect(document.documentElement.dataset.windowDragging).toBe("");

		dragRegion.dispatchEvent(pointerEvent("pointerup", { pointerId: 1 }));
		expect(document.documentElement.dataset.windowDragging).toBeUndefined();
	});

	it("keeps the window top within its WorkArea while dragging", async () => {
		const [position, setPosition] = createSignal({ x: 40, y: 50 });
		const onPositionChange = vi.fn(setPosition);
		dispose = render(
			() => (
				<Window.Manager>
					<Window.Stage
						ref={(element) => {
							element.getBoundingClientRect = () => new DOMRect(0, 10, 1000, 800);
						}}
					>
						<Window.WorkArea
							ref={(element) => {
								element.getBoundingClientRect = () => new DOMRect(0, 40, 1000, 760);
							}}
						/>
						<Window.Root
							id="bounded-drag"
							open
							onOpenChange={() => {}}
							size={{ inline: 300, block: 240 }}
							onSizeChange={() => {}}
							position={position()}
							onPositionChange={onPositionChange}
						>
							<Window.Positioner>
								<Window.Popup>
									<Window.DragRegion data-testid="bounded-drag-region" />
								</Window.Popup>
							</Window.Positioner>
						</Window.Root>
					</Window.Stage>
				</Window.Manager>
			),
			container,
		);
		window.dispatchEvent(new Event("resize"));
		await flushMicrotasks();

		const dragRegion = container.querySelector<HTMLElement>("[data-testid=bounded-drag-region]");
		if (!dragRegion) throw new Error("Window drag region did not render");
		installPointerCapture(dragRegion);
		dragRegion.dispatchEvent(
			pointerEvent("pointerdown", { button: 0, pointerId: 1, clientX: 100, clientY: 100 }),
		);
		dragRegion.dispatchEvent(
			pointerEvent("pointermove", { pointerId: 1, clientX: 120, clientY: 0 }),
		);

		expect(onPositionChange).toHaveBeenLastCalledWith({ x: 60, y: 30 });
	});

	it("resizes from an edge while honoring controlled state", () => {
		const { onSizeChange, onPositionChange } = mountWindow();
		const handle = container.querySelector<HTMLElement>("[data-testid=resize]");
		if (!handle) throw new Error("Resize handle did not render");
		installPointerCapture(handle);

		handle.dispatchEvent(
			pointerEvent("pointerdown", { button: 0, pointerId: 2, clientX: 300, clientY: 0 }),
		);
		handle.dispatchEvent(pointerEvent("pointermove", { pointerId: 2, clientX: 350, clientY: 0 }));

		expect(onSizeChange).toHaveBeenLastCalledWith({ inline: 350, block: 240 });
		expect(onPositionChange).toHaveBeenLastCalledWith({ x: 10, y: 20 });
		expect(document.documentElement.dataset.windowResizing).toBe("e");

		handle.dispatchEvent(pointerEvent("pointerup", { pointerId: 2 }));
		expect(document.documentElement.dataset.windowResizing).toBeUndefined();
	});

	it("mounts windows into the configured desktop container", () => {
		const desktop = document.createElement("div");
		document.body.append(desktop);
		dispose = render(
			() => (
				<Window.MountScope container={desktop}>
					<Window.Portal>
						<div data-testid="portalled-window" />
					</Window.Portal>
				</Window.MountScope>
			),
			container,
		);

		expect(desktop.querySelector("[data-testid=portalled-window]")).not.toBeNull();
		desktop.remove();
	});

	it("mounts dialogs into the window scope and limits modality to window content", async () => {
		const outside = document.createElement("button");
		document.body.append(outside);
		dispose = render(
			() => (
				<Window.OverlayScope data-testid="overlay-scope">
					<Window.Viewport data-testid="window-viewport">
						<Dialog.Root defaultOpen>
							<Dialog.Portal data-testid="dialog-portal">
								<Dialog.Popup aria-label="Window dialog">
									<Dialog.Close>Close</Dialog.Close>
								</Dialog.Popup>
							</Dialog.Portal>
						</Dialog.Root>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);

		await Promise.resolve();
		const viewport = container.querySelector<HTMLElement>("[data-testid=window-viewport]");
		const scope = container.querySelector<HTMLElement>("[data-testid=overlay-scope]");
		expect(scope?.querySelector("[data-testid=dialog-portal]")).not.toBeNull();
		expect(viewport?.style.overflow).toBe("hidden");
		expect(viewport?.inert).toBe(true);
		expect(outside.inert).toBe(false);
		expect(document.body.style.overflow).not.toBe("hidden");
		outside.focus();
		expect(document.activeElement).toBe(outside);

		scope?.querySelector<HTMLButtonElement>("button")?.click();
		await Promise.resolve();
		expect(scope?.querySelector("[data-testid=dialog-portal]")).toBeNull();
		expect(viewport?.style.overflow).toBe("");
		expect(viewport?.inert).toBe(false);
		outside.remove();
	});

	it("does not reactivate a window when its dialog exit finishes after focus moved elsewhere", async () => {
		const runAnimationFrame = installControlledAnimationFrames();
		const [activeWindow, setActiveWindow] = createSignal<"first" | "second">("first");
		const [dialogOpen, setDialogOpen] = createSignal(true);
		let currentTransition: ReturnType<typeof createPendingTransition> | undefined;

		dispose = render(
			() => (
				<>
					<Window.Root
						open
						onOpenChange={() => {}}
						active={activeWindow() === "first"}
						onActivate={() => setActiveWindow("first")}
						size={{ inline: 300, block: 240 }}
						onSizeChange={() => {}}
						position={{ x: 0, y: 0 }}
						onPositionChange={() => {}}
					>
						<Window.Positioner>
							<Window.Popup data-testid="first-window">
								<Window.OverlayScope>
									<Window.Viewport>
										<Dialog.Root open={dialogOpen()} onOpenChange={setDialogOpen}>
											<Dialog.Trigger>About</Dialog.Trigger>
											<Dialog.Portal>
												<Dialog.Popup
													aria-label="Animated window dialog"
													ref={(element) => {
														element.getAnimations = () =>
															currentTransition ? [currentTransition.animation] : [];
													}}
												>
													<Dialog.Close>Close dialog</Dialog.Close>
												</Dialog.Popup>
											</Dialog.Portal>
										</Dialog.Root>
									</Window.Viewport>
								</Window.OverlayScope>
							</Window.Popup>
						</Window.Positioner>
					</Window.Root>
					<Window.Root
						open
						onOpenChange={() => {}}
						active={activeWindow() === "second"}
						onActivate={() => setActiveWindow("second")}
						size={{ inline: 300, block: 240 }}
						onSizeChange={() => {}}
						position={{ x: 320, y: 0 }}
						onPositionChange={() => {}}
					>
						<Window.Positioner>
							<Window.Popup data-testid="second-window">
								<button type="button">Second window action</button>
							</Window.Popup>
						</Window.Positioner>
					</Window.Root>
				</>
			),
			container,
		);

		runAnimationFrame();
		await flushMicrotasks();
		currentTransition = createPendingTransition();
		const close = Array.from(container.querySelectorAll("button")).find(
			(button) => button.textContent === "Close dialog",
		);
		const secondAction = Array.from(container.querySelectorAll("button")).find(
			(button) => button.textContent === "Second window action",
		);
		if (!close || !secondAction) throw new Error("Window dialog test controls did not render");

		close.click();
		await flushMicrotasks();
		secondAction.focus();
		expect(activeWindow()).toBe("second");

		runAnimationFrame();
		currentTransition.finish();
		await flushMicrotasks();

		expect(document.activeElement).toBe(secondAction);
		expect(activeWindow()).toBe("second");
		expect(
			container.querySelector("[data-testid=second-window]")?.hasAttribute("data-active"),
		).toBe(true);
	});

	it("limits ordinary menu scroll locking to window content without modal isolation", async () => {
		const outside = document.createElement("button");
		document.body.append(outside);
		dispose = render(
			() => (
				<Window.OverlayScope data-testid="menu-overlay-scope">
					<Window.Viewport data-testid="menu-window-viewport">
						<Menu.Root defaultOpen>
							<Menu.Trigger>Menu trigger</Menu.Trigger>
							<Menu.Portal data-testid="window-menu-portal">
								<Menu.Positioner>
									<Menu.Popup>
										<Menu.Item>Close menu</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);

		await Promise.resolve();
		const viewport = container.querySelector<HTMLElement>("[data-testid=menu-window-viewport]");
		const scope = container.querySelector<HTMLElement>("[data-testid=menu-overlay-scope]");
		expect(scope?.querySelector("[data-testid=window-menu-portal]")).not.toBeNull();
		expect(viewport?.style.overflow).toBe("hidden");
		expect(viewport?.inert).toBe(false);
		expect(outside.inert).toBe(false);
		expect(document.body.style.overflow).not.toBe("hidden");

		scope?.querySelector<HTMLElement>("[role=menuitem]")?.click();
		await Promise.resolve();
		expect(scope?.querySelector("[data-testid=window-menu-portal]")).toBeNull();
		expect(viewport?.style.overflow).toBe("");
		expect(viewport?.inert).toBe(false);
		outside.remove();
	});

	it("limits ContextMenu modality and scroll locking to window content", async () => {
		const outside = document.createElement("button");
		document.body.append(outside);
		dispose = render(
			() => (
				<Window.OverlayScope data-testid="context-menu-overlay-scope">
					<Window.Viewport data-testid="context-menu-window-viewport">
						<ContextMenu.Root defaultOpen>
							<ContextMenu.Trigger>Context target</ContextMenu.Trigger>
							<ContextMenu.Portal data-testid="window-context-menu-portal">
								<ContextMenu.Positioner>
									<ContextMenu.Popup>
										<ContextMenu.Item>Close context menu</ContextMenu.Item>
									</ContextMenu.Popup>
								</ContextMenu.Positioner>
							</ContextMenu.Portal>
						</ContextMenu.Root>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);

		await Promise.resolve();
		const viewport = container.querySelector<HTMLElement>(
			"[data-testid=context-menu-window-viewport]",
		);
		const scope = container.querySelector<HTMLElement>("[data-testid=context-menu-overlay-scope]");
		expect(scope?.querySelector("[data-testid=window-context-menu-portal]")).not.toBeNull();
		expect(viewport?.style.overflow).toBe("hidden");
		expect(viewport?.inert).toBe(true);
		expect(outside.inert).toBe(false);
		expect(document.body.style.overflow).not.toBe("hidden");

		scope?.querySelector<HTMLElement>("[role=menuitem]")?.click();
		await Promise.resolve();
		expect(scope?.querySelector("[data-testid=window-context-menu-portal]")).toBeNull();
		expect(viewport?.style.overflow).toBe("");
		expect(viewport?.inert).toBe(false);
		outside.remove();
	});

	it("keeps Escape and focus trapping local to each window scope", async () => {
		const onFirstOpenChange = vi.fn();
		const onSecondOpenChange = vi.fn();
		dispose = render(
			() => (
				<>
					<Window.OverlayScope>
						<Window.Viewport>
							<Dialog.Root defaultOpen onOpenChange={onFirstOpenChange}>
								<Dialog.Portal>
									<Dialog.Popup aria-label="First window dialog">
										<button type="button">First window action</button>
									</Dialog.Popup>
								</Dialog.Portal>
							</Dialog.Root>
						</Window.Viewport>
					</Window.OverlayScope>
					<Window.OverlayScope>
						<Window.Viewport>
							<Dialog.Root defaultOpen onOpenChange={onSecondOpenChange}>
								<Dialog.Portal>
									<Dialog.Popup aria-label="Second window dialog">
										<button type="button">Second window action</button>
									</Dialog.Popup>
								</Dialog.Portal>
							</Dialog.Root>
						</Window.Viewport>
					</Window.OverlayScope>
				</>
			),
			container,
		);

		const firstAction = Array.from(container.querySelectorAll("button")).find(
			(button) => button.textContent === "First window action",
		);
		if (!firstAction) throw new Error("First scoped dialog did not render");
		firstAction.focus();
		expect(document.activeElement).toBe(firstAction);
		document.dispatchEvent(
			new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }),
		);
		await Promise.resolve();

		expect(onFirstOpenChange).toHaveBeenCalledWith(false);
		expect(onSecondOpenChange).not.toHaveBeenCalled();
		expect(container.querySelector('[aria-label="Second window dialog"]')).not.toBeNull();
	});

	it("routes outside presses only within the window containing the event", async () => {
		const onFirstOpenChange = vi.fn();
		const onSecondOpenChange = vi.fn();
		dispose = render(
			() => (
				<>
					<Window.OverlayScope>
						<Window.Viewport>
							<button type="button" data-testid="first-window-outside">
								First window content
							</button>
							<Popover.Root defaultOpen onOpenChange={onFirstOpenChange}>
								<Popover.Trigger>First trigger</Popover.Trigger>
								<Popover.Portal>
									<Popover.Positioner>
										<Popover.Popup>First popover</Popover.Popup>
									</Popover.Positioner>
								</Popover.Portal>
							</Popover.Root>
						</Window.Viewport>
					</Window.OverlayScope>
					<Window.OverlayScope>
						<Window.Viewport>
							<Popover.Root defaultOpen onOpenChange={onSecondOpenChange}>
								<Popover.Trigger>Second trigger</Popover.Trigger>
								<Popover.Portal>
									<Popover.Positioner>
										<Popover.Popup>Second popover</Popover.Popup>
									</Popover.Positioner>
								</Popover.Portal>
							</Popover.Root>
						</Window.Viewport>
					</Window.OverlayScope>
				</>
			),
			container,
		);

		container
			.querySelector("[data-testid=first-window-outside]")
			?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
		await Promise.resolve();

		expect(onFirstOpenChange).toHaveBeenCalledWith(false);
		expect(onSecondOpenChange).not.toHaveBeenCalled();
		expect(container.textContent).toContain("Second popover");
	});

	it("routes Escape through the owning Window.Popup boundary", async () => {
		const onDialogOpenChange = vi.fn();
		dispose = render(
			() => (
				<Window.Root
					open
					onOpenChange={() => {}}
					size={{ inline: 300, block: 240 }}
					onSizeChange={() => {}}
					position={{ x: 0, y: 0 }}
					onPositionChange={() => {}}
				>
					<Window.Positioner>
						<Window.Popup data-testid="window-popup">
							<Window.OverlayScope>
								<Window.Viewport>
									<Dialog.Root defaultOpen onOpenChange={onDialogOpenChange}>
										<Dialog.Portal>
											<Dialog.Popup aria-label="Window dialog">
												<button type="button">Dialog action</button>
											</Dialog.Popup>
										</Dialog.Portal>
									</Dialog.Root>
								</Window.Viewport>
							</Window.OverlayScope>
						</Window.Popup>
					</Window.Positioner>
				</Window.Root>
			),
			container,
		);

		const popup = container.querySelector<HTMLElement>("[data-testid=window-popup]");
		popup?.focus();
		expect(document.activeElement).toBe(popup);
		document.dispatchEvent(
			new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }),
		);
		await Promise.resolve();

		expect(onDialogOpenChange).toHaveBeenCalledWith(false);
	});

	it("keeps a scoped dialog open when a global titlebar popover opens", async () => {
		const onDialogOpenChange = vi.fn();
		const onPopoverOpenChange = vi.fn();
		dispose = render(
			() => (
				<Window.Root
					open
					onOpenChange={() => {}}
					size={{ inline: 300, block: 240 }}
					onSizeChange={() => {}}
					position={{ x: 0, y: 0 }}
					onPositionChange={() => {}}
				>
					<Window.Positioner>
						<Window.Popup>
							<Window.DragRegion data-testid="titlebar-drag" />
							<Popover.Root onOpenChange={onPopoverOpenChange}>
								<Popover.Trigger data-testid="titlebar-more">More</Popover.Trigger>
								<Popover.Portal>
									<Popover.Positioner>
										<Popover.Popup aria-label="Global titlebar popover">Global menu</Popover.Popup>
									</Popover.Positioner>
								</Popover.Portal>
							</Popover.Root>
							<Window.OverlayScope>
								<Window.Viewport>
									<Dialog.Root defaultOpen onOpenChange={onDialogOpenChange}>
										<Dialog.Portal>
											<Dialog.Popup aria-label="Scoped dialog">Dialog</Dialog.Popup>
										</Dialog.Portal>
									</Dialog.Root>
								</Window.Viewport>
							</Window.OverlayScope>
						</Window.Popup>
					</Window.Positioner>
				</Window.Root>
			),
			container,
		);

		const more = container.querySelector<HTMLButtonElement>("[data-testid=titlebar-more]");
		more?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }));
		more?.click();
		await Promise.resolve();

		expect(onDialogOpenChange).not.toHaveBeenCalled();
		expect(onPopoverOpenChange).toHaveBeenCalledWith(true);
		expect(container.querySelector('[aria-label="Scoped dialog"]')).not.toBeNull();
		expect(document.body.querySelector('[aria-label="Global titlebar popover"]')).not.toBeNull();

		const dragRegion = container.querySelector<HTMLElement>("[data-testid=titlebar-drag]");
		if (!dragRegion) throw new Error("Window drag region did not render");
		installPointerCapture(dragRegion);
		const titlebarPress = pointerEvent("pointerdown", {
			button: 0,
			pointerId: 3,
			clientX: 100,
			clientY: 20,
		});
		dragRegion.dispatchEvent(titlebarPress);
		await Promise.resolve();

		expect(titlebarPress.defaultPrevented).toBe(true);
		expect(onPopoverOpenChange).toHaveBeenLastCalledWith(false);
		expect(document.body.querySelector('[aria-label="Global titlebar popover"]')).toBeNull();
		expect(container.querySelector('[aria-label="Scoped dialog"]')).not.toBeNull();
	});

	it("keeps an explicit portal container in the inherited window scope", async () => {
		const [customHost, setCustomHost] = createSignal<HTMLElement>();
		const onOpenChange = vi.fn();
		dispose = render(
			() => (
				<Window.OverlayScope>
					<div ref={setCustomHost} data-testid="custom-overlay-host" />
					<Window.Viewport data-testid="scoped-viewport">
						<Show when={customHost()}>
							{(host) => (
								<Dialog.Root defaultOpen onOpenChange={onOpenChange}>
									<Dialog.Portal container={host()} data-testid="explicit-dialog-portal">
										<Dialog.Popup aria-label="Explicit container dialog">
											<button type="button">Dialog action</button>
										</Dialog.Popup>
									</Dialog.Portal>
								</Dialog.Root>
							)}
						</Show>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);

		await Promise.resolve();
		const viewport = container.querySelector<HTMLElement>("[data-testid=scoped-viewport]");
		const host = container.querySelector<HTMLElement>("[data-testid=custom-overlay-host]");
		expect(host?.querySelector("[data-testid=explicit-dialog-portal]")).not.toBeNull();
		expect(viewport?.style.overflow).toBe("hidden");
		expect(document.body.style.overflow).not.toBe("hidden");
		const action = host?.querySelector<HTMLButtonElement>("button");
		action?.focus();
		document.dispatchEvent(
			new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }),
		);
		await Promise.resolve();
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it("isolates siblings when an explicit dialog container is inside Window.Viewport", async () => {
		const [customHost, setCustomHost] = createSignal<HTMLElement>();
		dispose = render(
			() => (
				<Window.OverlayScope>
					<Window.Viewport data-testid="inline-scoped-viewport">
						<button type="button" data-testid="content-sibling">
							Content sibling
						</button>
						<div ref={setCustomHost} data-testid="inline-dialog-host">
							<button type="button" data-testid="host-sibling">
								Host sibling
							</button>
						</div>
						<Show when={customHost()}>
							{(host) => (
								<Dialog.Root defaultOpen>
									<Dialog.Portal container={host()} data-testid="inline-dialog-portal">
										<Dialog.Popup aria-label="Inline dialog">
											<Dialog.Close>Close inline dialog</Dialog.Close>
										</Dialog.Popup>
									</Dialog.Portal>
								</Dialog.Root>
							)}
						</Show>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);

		await Promise.resolve();
		const viewport = container.querySelector<HTMLElement>("[data-testid=inline-scoped-viewport]");
		const contentSibling = container.querySelector<HTMLElement>("[data-testid=content-sibling]");
		const hostSibling = container.querySelector<HTMLElement>("[data-testid=host-sibling]");
		expect(viewport?.inert).toBe(false);
		expect(contentSibling?.inert).toBe(true);
		expect(hostSibling?.inert).toBe(true);

		container
			.querySelector<HTMLButtonElement>("[data-testid=inline-dialog-portal] button")
			?.click();
		await Promise.resolve();
		expect(contentSibling?.inert).toBe(false);
		expect(hostSibling?.inert).toBe(false);
	});

	it("retargets scoped modality when Window.Viewport is replaced", async () => {
		const [alternate, setAlternate] = createSignal(false);
		dispose = render(
			() => (
				<Window.OverlayScope data-testid="retargeted-overlay-scope">
					<Show
						when={alternate()}
						fallback={
							<Window.Viewport data-testid="first-viewport">First viewport</Window.Viewport>
						}
					>
						<Window.Viewport data-testid="second-viewport">Second viewport</Window.Viewport>
					</Show>
					<Dialog.Root defaultOpen>
						<Dialog.Portal data-testid="retargeted-dialog-portal">
							<Dialog.Popup aria-label="Retargeted dialog">Dialog</Dialog.Popup>
						</Dialog.Portal>
					</Dialog.Root>
					<button type="button" onClick={() => setAlternate(true)} data-testid="replace-boundaries">
						Replace boundaries
					</button>
				</Window.OverlayScope>
			),
			container,
		);

		await Promise.resolve();
		const firstViewport = container.querySelector<HTMLElement>("[data-testid=first-viewport]");
		const scope = container.querySelector<HTMLElement>("[data-testid=retargeted-overlay-scope]");
		expect(firstViewport?.style.overflow).toBe("hidden");
		expect(firstViewport?.inert).toBe(true);
		expect(scope?.querySelector("[data-testid=retargeted-dialog-portal]")).not.toBeNull();

		container.querySelector<HTMLButtonElement>("[data-testid=replace-boundaries]")?.click();
		await Promise.resolve();
		const secondViewport = container.querySelector<HTMLElement>("[data-testid=second-viewport]");
		expect(firstViewport?.style.overflow).toBe("");
		expect(firstViewport?.inert).toBe(false);
		expect(secondViewport?.style.overflow).toBe("hidden");
		expect(secondViewport?.inert).toBe(true);
		expect(scope?.querySelector("[data-testid=retargeted-dialog-portal]")).not.toBeNull();
	});

	it("uses scoped positioning with explicit popover and menu containers", async () => {
		const [customHost, setCustomHost] = createSignal<HTMLElement>();
		const onMenuOpenChange = vi.fn();
		dispose = render(
			() => (
				<Window.OverlayScope>
					<div ref={setCustomHost} data-testid="custom-positioning-host" />
					<Window.Viewport>
						<Show when={customHost()}>
							{(host) => (
								<>
									<Popover.Root defaultOpen>
										<Popover.Trigger>Popover trigger</Popover.Trigger>
										<Popover.Portal container={host()}>
											<Popover.Positioner data-testid="explicit-popover-positioner">
												<Popover.Popup>Popover</Popover.Popup>
											</Popover.Positioner>
										</Popover.Portal>
									</Popover.Root>
									<Menu.Root defaultOpen onOpenChange={onMenuOpenChange}>
										<Menu.Trigger>Menu trigger</Menu.Trigger>
										<Menu.Portal container={host()}>
											<Menu.Positioner data-testid="explicit-menu-positioner">
												<Menu.Popup>
													<Menu.Item>Item</Menu.Item>
												</Menu.Popup>
											</Menu.Positioner>
										</Menu.Portal>
									</Menu.Root>
								</>
							)}
						</Show>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);

		await Promise.resolve();
		const host = container.querySelector<HTMLElement>("[data-testid=custom-positioning-host]");
		const popover = host?.querySelector<HTMLElement>("[data-testid=explicit-popover-positioner]");
		const menu = host?.querySelector<HTMLElement>("[data-testid=explicit-menu-positioner]");
		expect(popover?.style.position).toBe("absolute");
		expect(menu?.style.position).toBe("absolute");
		const item = host?.querySelector<HTMLElement>("[role=menuitem]");
		item?.focus();
		document.dispatchEvent(
			new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }),
		);
		await Promise.resolve();
		expect(onMenuOpenChange).toHaveBeenCalledWith(false);
	});

	it("mounts positioned popovers and menus into the window scope", async () => {
		dispose = render(
			() => (
				<Window.OverlayScope data-testid="overlay-scope">
					<Window.Viewport>
						<Popover.Root defaultOpen>
							<Popover.Trigger>Popover trigger</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner data-testid="scoped-popover-positioner">
									<Popover.Popup>Popover</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
						<Menu.Root defaultOpen>
							<Menu.Trigger>Menu trigger</Menu.Trigger>
							<Menu.Portal>
								<Menu.Positioner data-testid="scoped-menu-positioner">
									<Menu.Popup>
										<Menu.Item>Item</Menu.Item>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.Root>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);

		await Promise.resolve();
		const scope = container.querySelector<HTMLElement>("[data-testid=overlay-scope]");
		const popoverPositioner = scope?.querySelector<HTMLElement>(
			"[data-testid=scoped-popover-positioner]",
		);
		const menuPositioner = scope?.querySelector<HTMLElement>(
			"[data-testid=scoped-menu-positioner]",
		);
		expect(popoverPositioner?.style.position).toBe("absolute");
		expect(menuPositioner?.style.position).toBe("absolute");
	});
});
