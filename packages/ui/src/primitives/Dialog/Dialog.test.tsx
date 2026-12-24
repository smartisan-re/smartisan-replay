import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Popover } from "../Popover/index.ts";
import { Dialog } from "./index.ts";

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
	document.querySelectorAll("[data-dialog-test-outside]").forEach((element) => element.remove());
	vi.restoreAllMocks();
});

function buttonWithText(text: string): HTMLButtonElement | undefined {
	return Array.from(document.querySelectorAll("button")).find(
		(button) => button.textContent === text,
	);
}

function mountDialog(rootProps: Dialog.Root.Props = {}) {
	dispose = render(
		() => (
			<Dialog.Root {...rootProps}>
				<Dialog.Trigger>Open dialog</Dialog.Trigger>
				<Dialog.Portal data-testid="portal">
					<Dialog.Backdrop data-testid="backdrop" />
					<Dialog.Viewport>
						<Dialog.Popup>
							<Dialog.Title>Dialog title</Dialog.Title>
							<Dialog.Description>Dialog description</Dialog.Description>
							<button type="button">First action</button>
							<Dialog.Close>Close dialog</Dialog.Close>
						</Dialog.Popup>
					</Dialog.Viewport>
				</Dialog.Portal>
			</Dialog.Root>
		),
		container,
	);

	const trigger = buttonWithText("Open dialog");
	if (!trigger) throw new Error("Dialog trigger did not render");
	return trigger;
}

async function flushMicrotasks() {
	await Promise.resolve();
	await Promise.resolve();
}

function pressEscape() {
	document.dispatchEvent(
		new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }),
	);
}

function pointerClick(
	target: Element,
	options: { button?: number; isPrimary?: boolean; pointerType?: string } = {},
) {
	const button = options.button ?? 0;
	const pointerType = options.pointerType ?? "mouse";
	target.dispatchEvent(
		new PointerEvent("pointerdown", {
			bubbles: true,
			button,
			buttons: 1,
			isPrimary: options.isPrimary ?? true,
			pointerId: 1,
			pointerType,
		}),
	);
	target.dispatchEvent(
		new PointerEvent("pointerup", {
			bubbles: true,
			button,
			isPrimary: options.isPrimary ?? true,
			pointerId: 1,
			pointerType,
		}),
	);
	target.dispatchEvent(new MouseEvent("click", { bubbles: true, button, detail: 1 }));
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

describe("Dialog", () => {
	it("opens, labels the popup, focuses its first action, and closes", async () => {
		const onOpenChange = vi.fn();
		const trigger = mountDialog({ onOpenChange });

		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First action"));

		const popup = document.querySelector<HTMLElement>("[role=dialog]");
		const title = Array.from(document.querySelectorAll("h2")).find(
			(element) => element.textContent === "Dialog title",
		);
		const description = Array.from(document.querySelectorAll("p")).find(
			(element) => element.textContent === "Dialog description",
		);
		const portal = document.querySelector<HTMLElement>("[data-testid=portal]");
		expect(portal?.parentElement).toBe(document.body);
		expect(portal?.hasAttribute("data-overlay-portal")).toBe(true);
		expect(portal?.querySelector("[data-overlay-portal]")).toBeNull();
		expect(popup?.getAttribute("aria-modal")).toBe("true");
		expect(popup?.getAttribute("aria-labelledby")).toBe(title?.id);
		expect(popup?.getAttribute("aria-describedby")).toBe(description?.id);
		expect(trigger.getAttribute("aria-controls")).toBe(popup?.id);
		expect(onOpenChange).toHaveBeenLastCalledWith(true);

		buttonWithText("Close dialog")?.click();
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
	});

	it("supports ref-only initial and final focus targets", async () => {
		let initialTarget: HTMLButtonElement | undefined;
		let finalTarget: HTMLButtonElement | undefined;
		dispose = render(
			() => (
				<div>
					<button ref={(element) => (finalTarget = element)}>Final target</button>
					<Dialog.Root>
						<Dialog.Trigger>Open focused dialog</Dialog.Trigger>
						<Dialog.Portal>
							<Dialog.Popup initialFocus={() => initialTarget} finalFocus={() => finalTarget}>
								<button type="button">First action</button>
								<button ref={(element) => (initialTarget = element)}>Initial target</button>
								<Dialog.Close>Close focused dialog</Dialog.Close>
							</Dialog.Popup>
						</Dialog.Portal>
					</Dialog.Root>
				</div>
			),
			container,
		);

		buttonWithText("Open focused dialog")?.click();
		await vi.waitFor(() => expect(document.activeElement).toBe(initialTarget));

		buttonWithText("Close focused dialog")?.click();
		await flushMicrotasks();
		expect(document.activeElement).toBe(finalTarget);
	});

	it("allows automatic initial and final focus to be disabled", async () => {
		dispose = render(
			() => (
				<Dialog.Root>
					<Dialog.Trigger>Open unmanaged dialog</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Popup initialFocus={false} finalFocus={false}>
							<button type="button">Action</button>
							<Dialog.Close>Close unmanaged dialog</Dialog.Close>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			),
			container,
		);

		const trigger = buttonWithText("Open unmanaged dialog");
		trigger?.focus();
		trigger?.click();
		await flushMicrotasks();
		expect(document.activeElement).toBe(trigger);

		const closeButton = buttonWithText("Close unmanaged dialog");
		closeButton?.focus();
		expect(document.activeElement).toBe(closeButton);
		closeButton?.click();
		await flushMicrotasks();
		expect(document.activeElement).not.toBe(trigger);
	});

	it("applies explicit final focus after the exit transition completes", async () => {
		const runAnimationFrame = installControlledAnimationFrames();
		const [open, setOpen] = createSignal(true);
		let finalTarget: HTMLButtonElement | undefined;
		let currentTransition: ReturnType<typeof createPendingTransition> | undefined;
		dispose = render(
			() => (
				<div>
					<button ref={(element) => (finalTarget = element)}>Animated final target</button>
					<Dialog.Root open={open()}>
						<Dialog.Portal>
							<Dialog.Popup
								aria-label="Animated focused dialog"
								finalFocus={() => finalTarget}
								ref={(element) => {
									element.getAnimations = () =>
										currentTransition ? [currentTransition.animation] : [];
								}}
							/>
						</Dialog.Portal>
					</Dialog.Root>
				</div>
			),
			container,
		);

		runAnimationFrame();
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(
				document.querySelector('[aria-label="Animated focused dialog"]'),
			),
		);

		currentTransition = createPendingTransition();
		setOpen(false);
		await flushMicrotasks();
		expect(document.activeElement).not.toBe(finalTarget);

		runAnimationFrame();
		currentTransition.finish();
		await vi.waitFor(() => expect(document.activeElement).toBe(finalTarget));
	});

	it("closes on Escape and an intentional backdrop click, restoring trigger focus", async () => {
		const trigger = mountDialog();
		trigger.click();
		await flushMicrotasks();

		pressEscape();
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);

		trigger.click();
		await flushMicrotasks();
		const backdrop = document.querySelector("[data-testid=backdrop]");
		if (!backdrop) throw new Error("Dialog backdrop did not render");
		backdrop.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 0,
				isPrimary: true,
				pointerId: 1,
				pointerType: "mouse",
			}),
		);
		expect(document.querySelector("[role=dialog]")).not.toBeNull();
		backdrop.dispatchEvent(
			new PointerEvent("pointerup", {
				bubbles: true,
				button: 0,
				isPrimary: true,
				pointerId: 1,
				pointerType: "mouse",
			}),
		);
		backdrop.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, detail: 1 }));
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("only accepts a primary main-button click on the Backdrop or its descendants", async () => {
		dispose = render(
			() => (
				<Dialog.Root defaultOpen>
					<Dialog.Portal>
						<Dialog.Backdrop data-testid="target-backdrop">
							<span data-testid="backdrop-effect" />
						</Dialog.Backdrop>
						<Dialog.Viewport data-testid="dialog-viewport">
							<Dialog.Popup aria-label="Target dialog" />
						</Dialog.Viewport>
					</Dialog.Portal>
				</Dialog.Root>
			),
			container,
		);
		const backdrop = document.querySelector("[data-testid=target-backdrop]")!;
		const effect = document.querySelector("[data-testid=backdrop-effect]")!;
		const viewport = document.querySelector("[data-testid=dialog-viewport]")!;
		const popup = document.querySelector('[aria-label="Target dialog"]')!;

		pointerClick(viewport);
		pointerClick(backdrop, { button: 2 });
		pointerClick(backdrop, { isPrimary: false });
		popup.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 0,
				isPrimary: true,
				pointerId: 3,
				pointerType: "mouse",
			}),
		);
		effect.dispatchEvent(
			new PointerEvent("pointerup", {
				bubbles: true,
				button: 0,
				isPrimary: true,
				pointerId: 3,
				pointerType: "mouse",
			}),
		);
		effect.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, detail: 1 }));
		expect(document.querySelector('[aria-label="Target dialog"]')).not.toBeNull();

		pointerClick(effect);
		await flushMicrotasks();
		expect(document.querySelector('[aria-label="Target dialog"]')).toBeNull();
	});

	it("does not generate a Backdrop or pointer-dismiss when none is rendered", async () => {
		const outside = document.createElement("button");
		outside.dataset.dialogTestOutside = "";
		document.body.append(outside);
		dispose = render(
			() => (
				<Dialog.Root defaultOpen>
					<Dialog.Portal>
						<Dialog.Popup aria-label="Backdrop-free dialog" />
					</Dialog.Portal>
				</Dialog.Root>
			),
			container,
		);

		expect(document.querySelector("[data-testid=backdrop]")).toBeNull();
		pointerClick(outside);
		await flushMicrotasks();
		expect(document.querySelector('[aria-label="Backdrop-free dialog"]')).not.toBeNull();
	});

	it("locks scrolling and makes content outside the portal inert", async () => {
		const outside = document.createElement("button");
		outside.dataset.dialogTestOutside = "";
		outside.setAttribute("aria-hidden", "false");
		document.body.append(outside);
		document.body.style.overflow = "auto";
		const trigger = mountDialog();

		trigger.click();
		await flushMicrotasks();
		expect(document.body.style.overflow).toBe("hidden");
		expect(outside.inert).toBe(true);
		expect(outside.getAttribute("aria-hidden")).toBe("true");

		buttonWithText("Close dialog")?.click();
		await flushMicrotasks();
		expect(document.body.style.overflow).toBe("auto");
		expect(outside.inert).toBe(false);
		expect(outside.getAttribute("aria-hidden")).toBe("false");
		document.body.style.overflow = "";
	});

	it("traps keyboard and programmatic focus inside the popup", async () => {
		const outside = document.createElement("button");
		outside.dataset.dialogTestOutside = "";
		document.body.append(outside);
		const trigger = mountDialog();
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First action"));

		const close = buttonWithText("Close dialog");
		const first = buttonWithText("First action");
		if (!close || !first) throw new Error("Dialog actions did not render");
		close.focus();
		close.dispatchEvent(
			new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Tab" }),
		);
		expect(document.activeElement).toBe(first);

		outside.focus();
		expect(document.activeElement).toBe(first);
	});

	it("respects controlled state", () => {
		const onOpenChange = vi.fn();
		const trigger = mountDialog({ open: false, onOpenChange });
		trigger.click();

		expect(onOpenChange).toHaveBeenCalledWith(true);
		expect(document.querySelector("[role=dialog]")).toBeNull();
	});

	it("keeps only the top nested dialog active", async () => {
		dispose = render(
			() => (
				<Dialog.Root>
					<Dialog.Trigger>Open parent</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Popup aria-label="Parent dialog">
							<Dialog.Root>
								<Dialog.Trigger>Open child</Dialog.Trigger>
								<Dialog.Portal>
									<Dialog.Popup aria-label="Child dialog">
										<button type="button">Child action</button>
									</Dialog.Popup>
								</Dialog.Portal>
							</Dialog.Root>
							<button type="button">Parent action</button>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			),
			container,
		);

		const parentTrigger = buttonWithText("Open parent");
		parentTrigger?.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Open child"));
		const childTrigger = buttonWithText("Open child");
		childTrigger?.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Child action"));
		expect(document.querySelectorAll("[role=dialog]")).toHaveLength(2);

		pressEscape();
		await flushMicrotasks();
		expect(document.querySelector('[aria-label="Child dialog"]')).toBeNull();
		expect(document.querySelector('[aria-label="Parent dialog"]')).not.toBeNull();
		expect(document.activeElement).toBe(childTrigger);

		pressEscape();
		await flushMicrotasks();
		expect(document.querySelector('[aria-label="Parent dialog"]')).toBeNull();
		expect(document.activeElement).toBe(parentTrigger);
	});

	it("keeps a portalled child popover interactive inside the modal", async () => {
		dispose = render(
			() => (
				<Dialog.Root>
					<Dialog.Trigger>Open parent dialog</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Popup aria-label="Parent dialog">
							<Popover.Root>
								<Popover.Trigger>Open child popover</Popover.Trigger>
								<Popover.Portal>
									<Popover.Positioner>
										<Popover.Popup aria-label="Child popover">
											<button type="button">Child action</button>
										</Popover.Popup>
									</Popover.Positioner>
								</Popover.Portal>
							</Popover.Root>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			),
			container,
		);

		buttonWithText("Open parent dialog")?.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Open child popover"));
		buttonWithText("Open child popover")?.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Child action"));

		const childPopup = document.querySelector<HTMLElement>('[aria-label="Child popover"]');
		const childPortal = Array.from(document.body.children).find(
			(element): element is HTMLElement =>
				element instanceof HTMLElement && !!childPopup && element.contains(childPopup),
		);
		expect(childPortal?.inert).toBe(false);
		expect(childPortal?.getAttribute("aria-hidden")).not.toBe("true");
	});

	it("reacts to externally controlled state changes", async () => {
		const [open, setOpen] = createSignal(false);
		dispose = render(
			() => (
				<Dialog.Root open={open()} onOpenChange={setOpen}>
					<Dialog.Trigger>Open controlled</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Popup>
							<button type="button">Controlled action</button>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			),
			container,
		);

		buttonWithText("Open controlled")?.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Controlled action"));
		expect(document.querySelector("[role=dialog]")).not.toBeNull();
		setOpen(false);
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement?.textContent).toBe("Open controlled");
	});

	it("exposes transition states on every visual part and keeps closed content mounted", async () => {
		const runAnimationFrame = installControlledAnimationFrames();
		const onOpenChangeComplete = vi.fn();
		const [open, setOpen] = createSignal(false);
		let currentTransition: ReturnType<typeof createPendingTransition> | undefined;
		const outside = document.createElement("button");
		outside.dataset.dialogTestOutside = "";
		outside.setAttribute("aria-hidden", "false");
		document.body.append(outside);

		dispose = render(
			() => (
				<Dialog.Root
					open={open()}
					onOpenChange={setOpen}
					onOpenChangeComplete={onOpenChangeComplete}
				>
					<Dialog.Portal keepMounted data-testid="transition-portal">
						<Dialog.Backdrop data-testid="transition-backdrop" />
						<Dialog.Viewport data-testid="transition-viewport">
							<Dialog.Popup
								aria-label="Animated dialog"
								data-testid="transition-popup"
								ref={(element) => {
									element.getAnimations = () =>
										currentTransition ? [currentTransition.animation] : [];
								}}
							/>
						</Dialog.Viewport>
					</Dialog.Portal>
				</Dialog.Root>
			),
			container,
		);

		const parts = ["transition-backdrop", "transition-viewport", "transition-popup"].map(
			(testId) => {
				const element = document.querySelector<HTMLElement>(`[data-testid=${testId}]`);
				if (!element) throw new Error(`${testId} did not render`);
				return element;
			},
		);
		const portal = document.querySelector("[data-testid=transition-portal]");
		const viewport = document.querySelector<HTMLElement>("[data-testid=transition-viewport]");

		for (const part of parts) {
			expect(part.hidden).toBe(true);
			expect(part.hasAttribute("data-closed")).toBe(true);
			expect(part.hasAttribute("data-starting-style")).toBe(false);
			expect(part.hasAttribute("data-ending-style")).toBe(false);
		}
		expect(viewport?.style.pointerEvents).toBe("none");

		currentTransition = createPendingTransition();
		setOpen(true);
		await flushMicrotasks();
		expect(outside.inert).toBe(true);
		expect(outside.getAttribute("aria-hidden")).toBe("true");
		for (const part of parts) {
			expect(part.hidden).toBe(false);
			expect(part.hasAttribute("data-open")).toBe(true);
			expect(part.hasAttribute("data-starting-style")).toBe(true);
		}
		expect(viewport?.style.pointerEvents).toBe("");

		runAnimationFrame();
		for (const part of parts) expect(part.hasAttribute("data-starting-style")).toBe(false);
		runAnimationFrame();
		currentTransition.finish();
		await flushMicrotasks();
		expect(onOpenChangeComplete).toHaveBeenLastCalledWith(true);

		currentTransition = createPendingTransition();
		setOpen(false);
		await flushMicrotasks();
		expect(outside.inert).toBe(false);
		expect(outside.getAttribute("aria-hidden")).toBe("false");
		for (const part of parts) {
			expect(part.hidden).toBe(false);
			expect(part.hasAttribute("data-closed")).toBe(true);
			expect(part.hasAttribute("data-ending-style")).toBe(true);
		}
		expect(viewport?.style.pointerEvents).toBe("none");

		runAnimationFrame();
		currentTransition.finish();
		await flushMicrotasks();
		expect(document.querySelector("[data-testid=transition-portal]")).toBe(portal);
		for (const part of parts) {
			expect(part.hidden).toBe(true);
			expect(part.hasAttribute("data-closed")).toBe(true);
			expect(part.hasAttribute("data-starting-style")).toBe(false);
			expect(part.hasAttribute("data-ending-style")).toBe(false);
		}
		expect(onOpenChangeComplete).toHaveBeenLastCalledWith(false);
	});

	it("reverses an exit without returning to the starting style", async () => {
		const runAnimationFrame = installControlledAnimationFrames();
		const onOpenChangeComplete = vi.fn();
		const [open, setOpen] = createSignal(true);
		let currentTransition: ReturnType<typeof createPendingTransition> | undefined;

		dispose = render(
			() => (
				<Dialog.Root open={open()} onOpenChangeComplete={onOpenChangeComplete}>
					<Dialog.Portal>
						<Dialog.Popup
							aria-label="Reversing dialog"
							ref={(element) => {
								element.getAnimations = () =>
									currentTransition ? [currentTransition.animation] : [];
							}}
						/>
					</Dialog.Portal>
				</Dialog.Root>
			),
			container,
		);

		// Initial open does not enter through the starting style.
		const popup = document.querySelector<HTMLElement>('[aria-label="Reversing dialog"]');
		if (!popup) throw new Error("Reversing dialog did not render");
		expect(popup.hasAttribute("data-starting-style")).toBe(false);
		runAnimationFrame();
		await flushMicrotasks();

		const exitTransition = createPendingTransition();
		currentTransition = exitTransition;
		setOpen(false);
		await flushMicrotasks();
		expect(popup.hasAttribute("data-ending-style")).toBe(true);
		runAnimationFrame();

		const reverseTransition = createPendingTransition();
		currentTransition = reverseTransition;
		setOpen(true);
		await flushMicrotasks();
		expect(popup.hasAttribute("data-open")).toBe(true);
		expect(popup.hasAttribute("data-ending-style")).toBe(false);
		expect(popup.hasAttribute("data-starting-style")).toBe(false);

		runAnimationFrame();
		reverseTransition.finish();
		await flushMicrotasks();
		expect(onOpenChangeComplete).toHaveBeenLastCalledWith(true);
		expect(onOpenChangeComplete).not.toHaveBeenCalledWith(false);

		// Finishing the abandoned exit cannot commit its stale closed state.
		exitTransition.finish();
		await flushMicrotasks();
		expect(document.querySelector('[aria-label="Reversing dialog"]')).toBe(popup);
	});
});
