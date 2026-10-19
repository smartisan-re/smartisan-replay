import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Menu } from "./index.ts";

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
	document.querySelectorAll("[data-menu-test-outside]").forEach((element) => element.remove());
	vi.restoreAllMocks();
	vi.useRealTimers();
});

function elementWithText<T extends Element>(selector: string, text: string): T | undefined {
	return Array.from(document.querySelectorAll<T>(selector)).find(
		(element) => element.textContent === text,
	);
}

function mountMenu(
	rootProps: Menu.Root.Props = {},
	options: {
		onFirstClick?: (event: MouseEvent) => void;
	} = {},
): HTMLButtonElement {
	dispose = render(
		() => (
			<Menu.Root {...rootProps}>
				<Menu.Trigger>Open menu</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner side="bottom" align="start" sideOffset={8}>
						<Menu.Popup>
							<Menu.Item onClick={options.onFirstClick}>First action</Menu.Item>
							<Menu.Item disabled>Disabled action</Menu.Item>
							<Menu.Separator />
							<Menu.Item closeOnClick={false}>Persistent action</Menu.Item>
							<Menu.Item>Last action</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		),
		container,
	);

	const trigger = elementWithText<HTMLButtonElement>("button", "Open menu");
	if (!trigger) throw new Error("Menu trigger did not render");
	return trigger;
}

function mountSubmenu(options: { onNestedClick?: () => void } = {}): HTMLButtonElement {
	dispose = render(
		() => (
			<Menu.Root>
				<Menu.Trigger>Open submenu menu</Menu.Trigger>
				<Menu.Portal>
					<Menu.Positioner>
						<Menu.Popup>
							<Menu.Item>New document</Menu.Item>
							<Menu.SubmenuRoot openDelay={1} closeDelay={30}>
								<Menu.SubmenuTrigger label="Share">Share ▶</Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner sideOffset={4}>
										<Menu.Popup>
											<Menu.Item onClick={options.onNestedClick}>Email</Menu.Item>
											<Menu.Item disabled>Disabled nested item</Menu.Item>
											<Menu.Item>Messages</Menu.Item>
											<Menu.SubmenuRoot openDelay={1} closeDelay={30}>
												<Menu.SubmenuTrigger>More ▶</Menu.SubmenuTrigger>
												<Menu.Portal>
													<Menu.Positioner>
														<Menu.Popup>
															<Menu.Item>Deep action</Menu.Item>
														</Menu.Popup>
													</Menu.Positioner>
												</Menu.Portal>
											</Menu.SubmenuRoot>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
							<Menu.Item>Close document</Menu.Item>
						</Menu.Popup>
					</Menu.Positioner>
				</Menu.Portal>
			</Menu.Root>
		),
		container,
	);

	const trigger = elementWithText<HTMLButtonElement>("button", "Open submenu menu");
	if (!trigger) throw new Error("Submenu menu trigger did not render");
	return trigger;
}

function keyDown(target: EventTarget, key: string, shiftKey = false): void {
	target.dispatchEvent(
		new KeyboardEvent("keydown", {
			bubbles: true,
			cancelable: true,
			key,
			shiftKey,
		}),
	);
}

async function flushMicrotasks(): Promise<void> {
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

describe("Menu", () => {
	it("keeps an ordinary root menu non-modal and disables its internal Backdrop during exit", async () => {
		const runAnimationFrame = installControlledAnimationFrames();
		const [open, setOpen] = createSignal(true);
		let currentTransition: ReturnType<typeof createPendingTransition> | undefined;
		const outside = document.createElement("button");
		outside.dataset.menuTestOutside = "";
		outside.setAttribute("aria-hidden", "false");
		document.body.append(outside);

		dispose = render(
			() => (
				<Menu.Root open={open()}>
					<Menu.Trigger>Animated menu trigger</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup
								aria-label="Animated menu"
								ref={(element) => {
									element.getAnimations = () =>
										currentTransition ? [currentTransition.animation] : [];
								}}
							>
								<Menu.Item>Action</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);

		expect(outside.inert).toBe(false);
		expect(outside.getAttribute("aria-hidden")).toBe("false");
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]");
		expect(backdrop).not.toBeNull();
		expect(backdrop?.inert).toBe(false);
		runAnimationFrame();
		await flushMicrotasks();

		currentTransition = createPendingTransition();
		setOpen(false);
		await flushMicrotasks();

		const popup = document.querySelector<HTMLElement>('[aria-label="Animated menu"]');
		expect(popup?.hasAttribute("data-ending-style")).toBe(true);
		expect(outside.inert).toBe(false);
		expect(outside.getAttribute("aria-hidden")).toBe("false");
		expect(backdrop?.inert).toBe(true);
		expect(backdrop?.style.pointerEvents).toBe("none");

		runAnimationFrame();
		currentTransition.finish();
		await flushMicrotasks();
		expect(document.querySelector('[aria-label="Animated menu"]')).toBeNull();
		expect(document.querySelector("[data-overlay-internal-backdrop]")).toBeNull();
	});

	it("cuts the Trigger out of the generated Backdrop and does not trap focus", async () => {
		const outside = document.createElement("button");
		outside.dataset.menuTestOutside = "";
		outside.textContent = "Outside focus target";
		document.body.append(outside);
		const trigger = mountMenu();
		trigger.getBoundingClientRect = () => new DOMRect(10, 20, 80, 30);
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First action"));

		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]");
		expect(backdrop?.style.clipPath).toContain("10px 20px");
		expect(backdrop?.style.clipPath).toContain("90px 50px");
		expect(outside.inert).toBe(false);
		outside.focus();
		expect(document.activeElement).toBe(outside);
	});

	it("uses one primary mouse press on the internal Backdrop only to close", async () => {
		const outsideClick = vi.fn();
		const outside = document.createElement("button");
		outside.dataset.menuTestOutside = "";
		outside.addEventListener("click", outsideClick);
		document.body.append(outside);
		const trigger = mountMenu();
		trigger.click();
		await flushMicrotasks();
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;

		backdrop.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 2,
				isPrimary: true,
				pointerId: 1,
				pointerType: "mouse",
			}),
		);
		expect(document.querySelector('[role="menu"]')).not.toBeNull();

		backdrop.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 0,
				isPrimary: true,
				pointerId: 2,
				pointerType: "mouse",
			}),
		);
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(outsideClick).not.toHaveBeenCalled();
	});

	it("waits for the end of a primary touch before dismissing", async () => {
		const trigger = mountMenu();
		trigger.click();
		await flushMicrotasks();
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;
		backdrop.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 0,
				clientX: 100,
				clientY: 100,
				isPrimary: true,
				pointerId: 7,
				pointerType: "touch",
			}),
		);
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
		backdrop.dispatchEvent(
			new PointerEvent("pointerup", {
				bubbles: true,
				button: 0,
				clientX: 100,
				clientY: 100,
				isPrimary: true,
				pointerId: 7,
				pointerType: "touch",
			}),
		);
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
	});

	it("opens with menu semantics and focuses the first navigable item", async () => {
		const onOpenChange = vi.fn();
		const trigger = mountMenu({ onOpenChange });
		trigger.click();

		await vi.waitFor(() => {
			expect(document.activeElement?.textContent).toBe("First action");
		});
		const popup = document.querySelector<HTMLElement>('[role="menu"]');
		expect(trigger.getAttribute("aria-haspopup")).toBe("menu");
		expect(trigger.getAttribute("aria-expanded")).toBe("true");
		expect(trigger.getAttribute("aria-controls")).toBe(popup?.id);
		expect(popup?.getAttribute("aria-labelledby")).toBe(trigger.id);
		expect(popup?.getAttribute("aria-orientation")).toBe("vertical");
		expect(document.querySelectorAll('[role="menuitem"]')).toHaveLength(4);
		expect(document.querySelector('[role="separator"]')).not.toBeNull();
		expect(onOpenChange).toHaveBeenLastCalledWith(true);
	});

	it("opens from a short mouse click without highlighting the first item", async () => {
		const trigger = mountMenu();
		trigger.getBoundingClientRect = () => new DOMRect(10, 20, 80, 30);
		trigger.focus();
		trigger.dispatchEvent(
			new MouseEvent("mousedown", {
				bubbles: true,
				button: 0,
				cancelable: true,
				clientX: 30,
				clientY: 30,
			}),
		);
		await flushMicrotasks();
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;
		backdrop.dispatchEvent(
			new MouseEvent("mouseup", {
				bubbles: true,
				button: 0,
				clientX: 30,
				clientY: 30,
			}),
		);
		await flushMicrotasks();

		expect(document.querySelector('[role="menu"]')).not.toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("opens on primary mousedown and selects on a deliberate release over an item", async () => {
		vi.useFakeTimers();
		const onFirstClick = vi.fn();
		const trigger = mountMenu({}, { onFirstClick });

		trigger.dispatchEvent(
			new MouseEvent("mousedown", { bubbles: true, button: 0, cancelable: true }),
		);
		await flushMicrotasks();
		const firstItem = elementWithText<HTMLElement>('[role="menuitem"]', "First action")!;
		expect(document.querySelector('[role="menu"]')).not.toBeNull();

		await vi.advanceTimersByTimeAsync(199);
		firstItem.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
		expect(onFirstClick).not.toHaveBeenCalled();
		expect(document.querySelector('[role="menu"]')).not.toBeNull();

		keyDown(document, "Escape");
		await flushMicrotasks();
		trigger.dispatchEvent(
			new MouseEvent("mousedown", { bubbles: true, button: 0, cancelable: true }),
		);
		await vi.advanceTimersByTimeAsync(200);
		const reopenedFirstItem = elementWithText<HTMLElement>('[role="menuitem"]', "First action")!;
		reopenedFirstItem.dispatchEvent(
			new MouseEvent("mouseup", {
				bubbles: true,
				button: 0,
				clientX: 40,
				clientY: 60,
				ctrlKey: true,
			}),
		);
		await flushMicrotasks();

		expect(onFirstClick).toHaveBeenCalledTimes(1);
		expect(onFirstClick.mock.calls[0]?.[0]).toMatchObject({ ctrlKey: true, detail: 1 });
		expect(document.querySelector('[role="menu"]')).toBeNull();
	});

	it("cancels a held trigger opening when the mouse is released outside the menu", async () => {
		const trigger = mountMenu();
		trigger.dispatchEvent(
			new MouseEvent("mousedown", { bubbles: true, button: 0, cancelable: true }),
		);
		await flushMicrotasks();
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;

		backdrop.dispatchEvent(
			new MouseEvent("mouseup", {
				bubbles: true,
				button: 0,
				clientX: 1000,
				clientY: 1000,
			}),
		);
		await flushMicrotasks();

		expect(document.querySelector('[role="menu"]')).toBeNull();
	});

	it("carries a held trigger press through a portalled submenu", async () => {
		vi.useFakeTimers();
		const onNestedClick = vi.fn();
		const trigger = mountSubmenu({ onNestedClick });
		trigger.dispatchEvent(
			new MouseEvent("mousedown", { bubbles: true, button: 0, cancelable: true }),
		);
		const submenuTrigger = elementWithText<HTMLElement>('[role="menuitem"]', "Share ▶")!;
		submenuTrigger.dispatchEvent(
			new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }),
		);
		await vi.advanceTimersByTimeAsync(200);
		const nestedItem = elementWithText<HTMLElement>('[role="menuitem"]', "Email")!;

		nestedItem.dispatchEvent(new MouseEvent("mouseup", { bubbles: true, button: 0 }));
		await flushMicrotasks();

		expect(onNestedClick).toHaveBeenCalledTimes(1);
		expect(document.querySelector('[role="menu"]')).toBeNull();
	});

	it("opens on ArrowUp at the last item and includes disabled items in navigation", async () => {
		const trigger = mountMenu();
		keyDown(trigger, "ArrowUp");
		await vi.waitFor(() => {
			expect(document.activeElement?.textContent).toBe("Last action");
		});

		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.textContent).toBe("First action");
		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.textContent).toBe("Disabled action");
		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.textContent).toBe("Persistent action");
		keyDown(document.activeElement!, "Home");
		expect(document.activeElement?.textContent).toBe("First action");
		keyDown(document.activeElement!, "End");
		expect(document.activeElement?.textContent).toBe("Last action");
	});

	it("does not wrap arrow navigation when loopFocus is false", async () => {
		const trigger = mountMenu({ loopFocus: false });
		keyDown(trigger, "ArrowUp");
		await vi.waitFor(() => {
			expect(document.activeElement?.textContent).toBe("Last action");
		});

		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.textContent).toBe("Last action");
	});

	it("navigates by typed text and supports multi-character queries", async () => {
		const trigger = mountMenu();
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First action"));

		keyDown(document.activeElement!, "l");
		expect(document.activeElement?.textContent).toBe("Last action");
		keyDown(document, "Escape");
		await flushMicrotasks();
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First action"));
		keyDown(document.activeElement!, "p");
		expect(document.activeElement?.textContent).toBe("Persistent action");
		keyDown(document.activeElement!, "e");
		expect(document.activeElement?.textContent).toBe("Persistent action");
	});

	it("uses item labels for typeahead and includes disabled matches", async () => {
		dispose = render(
			() => (
				<Menu.Root>
					<Menu.Trigger>Open labeled menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>Alpha</Menu.Item>
								<Menu.Item label="Zulu">Visually different</Menu.Item>
								<Menu.Item label="Zoom" disabled>
									Disabled match
								</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open labeled menu");
		trigger?.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Alpha"));

		keyDown(document.activeElement!, "z");
		expect(document.activeElement?.textContent).toBe("Visually different");
		keyDown(document.activeElement!, "z");
		expect(document.activeElement?.textContent).toBe("Disabled match");
		keyDown(document.activeElement!, "Enter");
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
	});

	it("cycles items that share the same typed character", async () => {
		dispose = render(
			() => (
				<Menu.Root>
					<Menu.Trigger>Open cycling menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>Alpha</Menu.Item>
								<Menu.Item>Archive</Menu.Item>
								<Menu.Item>Arrange</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open cycling menu");
		trigger?.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Alpha"));

		keyDown(document.activeElement!, "a");
		expect(document.activeElement?.textContent).toBe("Archive");
		keyDown(document.activeElement!, "a");
		expect(document.activeElement?.textContent).toBe("Arrange");
	});

	it("selects items with Enter, closes, and restores trigger focus", async () => {
		const onFirstClick = vi.fn();
		const trigger = mountMenu({}, { onFirstClick });
		keyDown(trigger, "ArrowDown");
		await vi.waitFor(() => {
			expect(document.activeElement?.textContent).toBe("First action");
		});

		keyDown(document.activeElement!, "Enter");
		await flushMicrotasks();
		expect(onFirstClick).toHaveBeenCalledOnce();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("keeps the menu open when closeOnClick is false or selection is prevented", async () => {
		const trigger = mountMenu({}, { onFirstClick: (event) => event.preventDefault() });
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First action"));

		elementWithText<HTMLElement>('[role="menuitem"]', "First action")?.click();
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
		elementWithText<HTMLElement>('[role="menuitem"]', "Persistent action")?.click();
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
	});

	it("closes only on enabled items", async () => {
		const trigger = mountMenu();
		trigger.click();
		await flushMicrotasks();

		elementWithText<HTMLElement>('[role="menuitem"]', "Disabled action")?.click();
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
		elementWithText<HTMLElement>('[role="menuitem"]', "Last action")?.click();
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
	});

	it("closes with Escape and restores focus to the trigger", async () => {
		const trigger = mountMenu();
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First action"));

		keyDown(document, "Escape");
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("closes on an outside press without restoring trigger focus", async () => {
		const outside = document.createElement("button");
		outside.textContent = "Outside";
		document.body.append(outside);
		const trigger = mountMenu();
		trigger.click();
		await flushMicrotasks();

		outside.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
		outside.focus();
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(outside);
		outside.remove();
	});

	it("respects controlled and disabled root state", () => {
		const onOpenChange = vi.fn();
		const trigger = mountMenu({ open: false, onOpenChange });
		trigger.click();
		expect(onOpenChange).toHaveBeenCalledWith(true);
		expect(document.querySelector('[role="menu"]')).toBeNull();

		dispose?.();
		dispose = undefined;
		container.replaceChildren();
		const disabledTrigger = mountMenu({ disabled: true, onOpenChange });
		expect(disabledTrigger.disabled).toBe(true);
		disabledTrigger.click();
		expect(onOpenChange).toHaveBeenCalledTimes(1);
	});

	it("restores focus when externally controlled state closes the menu", async () => {
		const [open, setOpen] = createSignal(false);
		dispose = render(
			() => (
				<Menu.Root open={open()} onOpenChange={setOpen}>
					<Menu.Trigger>Open controlled menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>Controlled menu action</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open controlled menu")!;
		trigger.click();
		await vi.waitFor(() =>
			expect(document.activeElement?.textContent).toBe("Controlled menu action"),
		);

		setOpen(false);
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("positions the popup and exposes open state on its visual containers", async () => {
		const trigger = mountMenu();
		trigger.click();
		await flushMicrotasks();
		const popup = document.querySelector<HTMLElement>('[role="menu"]');
		const positioner = popup?.parentElement;

		expect(positioner?.style.position).toBe("absolute");
		await vi.waitFor(() => expect(positioner?.style.visibility).toBe("visible"));
		expect(trigger.getAttributeNames().filter((name) => name.startsWith("data-"))).toEqual([]);
		expect(positioner?.hasAttribute("data-open")).toBe(true);
		expect(positioner?.inert).toBe(false);
		expect(popup?.hasAttribute("data-open")).toBe(true);
		expect(positioner?.getAttribute("data-side")).toMatch(/^(top|right|bottom|left)$/);
		expect(positioner?.getAttribute("data-align")).toMatch(/^(start|center|end)$/);
		expect(popup?.getAttribute("data-side")).toBe(positioner?.getAttribute("data-side"));
		expect(popup?.getAttribute("data-align")).toBe(positioner?.getAttribute("data-align"));
	});

	it("keeps closed visual containers hidden when the portal is kept mounted", () => {
		dispose = render(
			() => (
				<Menu.Root open={false}>
					<Menu.Trigger>Open kept menu</Menu.Trigger>
					<Menu.Portal keepMounted data-testid="kept-menu-portal">
						<Menu.Positioner data-testid="kept-menu-positioner">
							<Menu.Popup aria-label="Kept menu" />
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);

		const positioner = document.querySelector<HTMLElement>("[data-testid=kept-menu-positioner]");
		const popup = document.querySelector<HTMLElement>('[aria-label="Kept menu"]');
		expect(positioner?.inert).toBe(true);
		expect(document.querySelector("[data-testid=kept-menu-portal]")).not.toBeNull();
		for (const element of [positioner, popup]) {
			expect(element?.hidden).toBe(true);
			expect(element?.hasAttribute("data-closed")).toBe(true);
			expect(element?.hasAttribute("data-starting-style")).toBe(false);
			expect(element?.hasAttribute("data-ending-style")).toBe(false);
		}
	});

	it("opens a submenu with ArrowRight and returns to its trigger with ArrowLeft", async () => {
		const trigger = mountSubmenu();
		keyDown(trigger, "ArrowDown");
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("New document"));

		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.textContent).toBe("Share ▶");
		keyDown(document.activeElement!, "ArrowRight");
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Email"));

		const menus = document.querySelectorAll('[role="menu"]');
		expect(menus).toHaveLength(2);
		expect(elementWithText('[role="menuitem"]', "Share ▶")?.getAttribute("aria-expanded")).toBe(
			"true",
		);

		keyDown(document.activeElement!, "ArrowLeft");
		await flushMicrotasks();
		expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
		expect(document.activeElement?.textContent).toBe("Share ▶");
	});

	it("does not move focus when a controlled submenu opens programmatically", async () => {
		const [submenuOpen, setSubmenuOpen] = createSignal(false);
		dispose = render(
			() => (
				<Menu.Root defaultOpen>
					<Menu.Trigger>Open controlled submenu menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.SubmenuRoot open={submenuOpen()}>
									<Menu.SubmenuTrigger>Controlled submenu</Menu.SubmenuTrigger>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup>
												<Menu.Item>Nested action</Menu.Item>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.SubmenuRoot>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const submenuTrigger = elementWithText<HTMLElement>('[role="menuitem"]', "Controlled submenu")!;
		await vi.waitFor(() => expect(document.activeElement).toBe(submenuTrigger));

		setSubmenuOpen(true);
		await flushMicrotasks();

		expect(document.querySelectorAll('[role="menu"]')).toHaveLength(2);
		expect(document.activeElement).toBe(submenuTrigger);
	});

	it("Escape closes only the current submenu, then closes the root menu", async () => {
		const trigger = mountSubmenu();
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("New document"));
		keyDown(document.activeElement!, "ArrowDown");
		keyDown(document.activeElement!, "ArrowRight");
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Email"));

		keyDown(document, "Escape");
		await flushMicrotasks();
		expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
		expect(document.activeElement?.textContent).toBe("Share ▶");

		keyDown(document, "Escape");
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("selecting a submenu item closes the whole tree and restores root focus", async () => {
		const onNestedClick = vi.fn();
		const trigger = mountSubmenu({ onNestedClick });
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("New document"));
		keyDown(document.activeElement!, "ArrowDown");
		keyDown(document.activeElement!, "ArrowRight");
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Email"));

		keyDown(document.activeElement!, "Enter");
		await flushMicrotasks();
		expect(onNestedClick).toHaveBeenCalledOnce();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("opens on hover and keeps the submenu open while crossing into its popup", async () => {
		const trigger = mountSubmenu();
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("New document"));
		const submenuTrigger = elementWithText<HTMLElement>('[role="menuitem"]', "Share ▶")!;

		submenuTrigger.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
		await vi.waitFor(() => expect(document.querySelectorAll('[role="menu"]')).toHaveLength(2));
		const submenuPopup = Array.from(document.querySelectorAll<HTMLElement>('[role="menu"]'))[1]!;
		submenuTrigger.dispatchEvent(new PointerEvent("pointerleave"));
		submenuPopup.dispatchEvent(new PointerEvent("pointerenter"));
		await new Promise((resolve) => setTimeout(resolve, 40));

		expect(document.querySelectorAll('[role="menu"]')).toHaveLength(2);
		expect(document.activeElement).toBe(document.querySelector('[role="menu"]'));
		expect(submenuTrigger.hasAttribute("data-highlighted")).toBe(false);
	});

	it("keeps ancestor submenus open while crossing into a deeper portalled popup", async () => {
		const trigger = mountSubmenu();
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("New document"));
		const shareTrigger = elementWithText<HTMLElement>('[role="menuitem"]', "Share ▶")!;
		shareTrigger.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
		await vi.waitFor(() => expect(document.querySelectorAll('[role="menu"]')).toHaveLength(2));

		const moreTrigger = elementWithText<HTMLElement>('[role="menuitem"]', "More ▶")!;
		moreTrigger.dispatchEvent(new PointerEvent("pointermove", { bubbles: true }));
		await vi.waitFor(() => expect(document.querySelectorAll('[role="menu"]')).toHaveLength(3));
		const menus = Array.from(document.querySelectorAll<HTMLElement>('[role="menu"]'));
		moreTrigger.dispatchEvent(new PointerEvent("pointerleave"));
		menus[1]?.dispatchEvent(new PointerEvent("pointerleave"));
		menus[2]?.dispatchEvent(new PointerEvent("pointerenter"));
		await new Promise((resolve) => setTimeout(resolve, 40));

		expect(document.querySelectorAll('[role="menu"]')).toHaveLength(3);
		expect(document.activeElement).toBe(menus[1]);
		expect(moreTrigger.hasAttribute("data-highlighted")).toBe(false);
	});

	it("toggles uncontrolled checkbox items without closing by default", async () => {
		const onCheckedChange = vi.fn();
		dispose = render(
			() => (
				<Menu.Root>
					<Menu.Trigger>Open checkbox menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem
									defaultChecked
									onCheckedChange={onCheckedChange}
									aria-label="Show minimap"
								>
									<Menu.CheckboxItemIndicator>✓</Menu.CheckboxItemIndicator>
									Show minimap
								</Menu.CheckboxItem>
								<Menu.CheckboxItem aria-label="Show sidebar">
									<Menu.CheckboxItemIndicator keepMounted>✓</Menu.CheckboxItemIndicator>
									Show sidebar
								</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open checkbox menu")!;
		trigger.click();
		await vi.waitFor(() =>
			expect(document.activeElement?.getAttribute("aria-label")).toBe("Show minimap"),
		);
		const minimap = document.querySelector<HTMLElement>('[aria-label="Show minimap"]')!;
		const sidebar = document.querySelector<HTMLElement>('[aria-label="Show sidebar"]')!;

		expect(minimap.getAttribute("role")).toBe("menuitemcheckbox");
		expect(minimap.getAttribute("aria-checked")).toBe("true");
		expect(minimap.querySelector("span")?.hidden).toBe(false);
		expect(sidebar.getAttribute("aria-checked")).toBe("false");
		expect(sidebar.querySelector("span")?.hidden).toBe(true);

		keyDown(minimap, " ");
		expect(onCheckedChange).toHaveBeenCalledWith(false);
		expect(minimap.getAttribute("aria-checked")).toBe("false");
		expect(minimap.querySelector("span")).toBeNull();
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
	});

	it("supports controlled checkboxes and opt-in closeOnClick", async () => {
		const onCheckedChange = vi.fn();
		dispose = render(
			() => (
				<Menu.Root>
					<Menu.Trigger>Open controlled checkbox menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.CheckboxItem checked closeOnClick onCheckedChange={onCheckedChange}>
									Controlled option
								</Menu.CheckboxItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open controlled checkbox menu")!;
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Controlled option"));

		keyDown(document.activeElement!, "Enter");
		await flushMicrotasks();
		expect(onCheckedChange).toHaveBeenCalledWith(false);
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("selects one uncontrolled radio item and supports keyboard navigation", async () => {
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<Menu.Root>
					<Menu.Trigger>Open radio menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.RadioGroup defaultValue="date" onValueChange={onValueChange}>
									<Menu.RadioItem value="date" aria-label="Sort by date">
										<Menu.RadioItemIndicator>●</Menu.RadioItemIndicator>
										Date
									</Menu.RadioItem>
									<Menu.RadioItem value="name" aria-label="Sort by name">
										<Menu.RadioItemIndicator>●</Menu.RadioItemIndicator>
										Name
									</Menu.RadioItem>
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open radio menu")!;
		trigger.click();
		await vi.waitFor(() =>
			expect(document.activeElement?.getAttribute("aria-label")).toBe("Sort by date"),
		);
		const date = document.querySelector<HTMLElement>('[aria-label="Sort by date"]')!;
		const name = document.querySelector<HTMLElement>('[aria-label="Sort by name"]')!;

		expect(date.getAttribute("role")).toBe("menuitemradio");
		expect(date.getAttribute("aria-checked")).toBe("true");
		keyDown(date, "ArrowDown");
		expect(document.activeElement).toBe(name);
		keyDown(name, "Enter");
		expect(onValueChange).toHaveBeenCalledWith("name");
		expect(date.getAttribute("aria-checked")).toBe("false");
		expect(name.getAttribute("aria-checked")).toBe("true");
		expect(date.querySelector("span")).toBeNull();
		expect(name.querySelector("span")?.textContent).toBe("●");
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
	});

	it("keeps controlled radio state while navigating through a disabled radio group", async () => {
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<Menu.Root>
					<Menu.Trigger>Open disabled radio menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>First</Menu.Item>
								<Menu.RadioGroup value="one" disabled onValueChange={onValueChange}>
									<Menu.RadioItem value="one">One</Menu.RadioItem>
									<Menu.RadioItem value="two">Two</Menu.RadioItem>
								</Menu.RadioGroup>
								<Menu.Item>Last</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open disabled radio menu")!;
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First"));
		const radios = document.querySelectorAll<HTMLElement>('[role="menuitemradio"]');

		expect(radios[0]?.getAttribute("aria-disabled")).toBe("true");
		radios[1]?.click();
		expect(onValueChange).not.toHaveBeenCalled();
		expect(radios[0]?.getAttribute("aria-checked")).toBe("true");
		expect(radios[1]?.getAttribute("aria-checked")).toBe("false");
		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.textContent).toBe("One");
		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.textContent).toBe("Two");
		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.textContent).toBe("Last");
	});

	it("automatically labels groups and radio groups", async () => {
		dispose = render(
			() => (
				<Menu.Root>
					<Menu.Trigger>Open grouped menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Group>
									<Menu.GroupLabel>Document actions</Menu.GroupLabel>
									<Menu.Item>Rename</Menu.Item>
								</Menu.Group>
								<Menu.RadioGroup defaultValue="date">
									<Menu.GroupLabel id="sort-label">Sort order</Menu.GroupLabel>
									<Menu.RadioItem value="date">Date</Menu.RadioItem>
								</Menu.RadioGroup>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open grouped menu")!;
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Rename"));
		const groups = document.querySelectorAll<HTMLElement>('[role="group"]');
		const actionLabel = elementWithText<HTMLElement>("div", "Document actions")!;
		const radioLabel = document.getElementById("sort-label")!;

		expect(groups).toHaveLength(2);
		expect(actionLabel.id).toMatch(/^menu-group-label-/);
		expect(groups[0]?.getAttribute("aria-labelledby")).toBe(actionLabel.id);
		expect(groups[1]?.getAttribute("aria-labelledby")).toBe(radioLabel.id);
	});

	it("navigates links as menu items and keeps the menu open by default", async () => {
		const onLinkClick = vi.fn((event: MouseEvent) => event.preventDefault());
		dispose = render(
			() => (
				<Menu.Root>
					<Menu.Trigger>Open links menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>First action</Menu.Item>
								<Menu.LinkItem href="/projects" label="Projects" onClick={onLinkClick}>
									Go to projects
								</Menu.LinkItem>
								<Menu.LinkItem href="/disabled" disabled>
									Disabled link
								</Menu.LinkItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open links menu")!;
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First action"));

		keyDown(document.activeElement!, "p");
		const link = document.activeElement as HTMLAnchorElement;
		expect(link.tagName).toBe("A");
		expect(link.getAttribute("role")).toBe("menuitem");
		expect(link.getAttribute("href")).toBe("/projects");
		keyDown(link, "Enter");
		expect(onLinkClick).toHaveBeenCalledOnce();
		expect(document.querySelector('[role="menu"]')).not.toBeNull();

		const disabledLink = elementWithText<HTMLAnchorElement>("a", "Disabled link")!;
		const dispatched = disabledLink.dispatchEvent(
			new MouseEvent("click", { bubbles: true, cancelable: true }),
		);
		expect(dispatched).toBe(false);
		expect(disabledLink.getAttribute("aria-disabled")).toBe("true");
	});

	it("optionally closes after activating a link", async () => {
		dispose = render(
			() => (
				<Menu.Root>
					<Menu.Trigger>Open closing link menu</Menu.Trigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.LinkItem closeOnClick>Close with link</Menu.LinkItem>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.Root>
			),
			container,
		);
		const trigger = elementWithText<HTMLButtonElement>("button", "Open closing link menu")!;
		trigger.click();
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Close with link"));

		keyDown(document.activeElement!, "Enter");
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});
});
