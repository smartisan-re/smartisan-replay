import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ContextMenu } from "./index.ts";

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
	document
		.querySelectorAll("[data-context-menu-test-outside]")
		.forEach((element) => element.remove());
	vi.restoreAllMocks();
	vi.useRealTimers();
});

function mountContextMenu(
	rootProps: ContextMenu.Root.Props = {},
	onTriggerContextMenu?: (event: PointerEvent) => void,
	onCutClick?: (event: MouseEvent) => void,
	keepMounted = false,
): HTMLElement {
	dispose = render(
		() => (
			<ContextMenu.Root {...rootProps}>
				<ContextMenu.Trigger onContextMenu={onTriggerContextMenu}>
					Right click here
				</ContextMenu.Trigger>
				<ContextMenu.Portal keepMounted={keepMounted}>
					<ContextMenu.Positioner align="start">
						<ContextMenu.Popup>
							<ContextMenu.Item onClick={onCutClick}>Cut</ContextMenu.Item>
							<ContextMenu.Item disabled>Unavailable</ContextMenu.Item>
							<ContextMenu.Separator />
							<ContextMenu.Item>Paste</ContextMenu.Item>
						</ContextMenu.Popup>
					</ContextMenu.Positioner>
				</ContextMenu.Portal>
			</ContextMenu.Root>
		),
		container,
	);

	const trigger = Array.from(container.querySelectorAll<HTMLElement>("div")).find(
		(element) => element.textContent === "Right click here",
	);
	if (!trigger) throw new Error("Context menu trigger did not render");
	return trigger;
}

function openAt(trigger: HTMLElement, x = 120, y = 80): boolean {
	return trigger.dispatchEvent(
		new PointerEvent("contextmenu", {
			bubbles: true,
			button: 2,
			cancelable: true,
			clientX: x,
			clientY: y,
			pointerType: "mouse",
		}),
	);
}

function keyDown(target: EventTarget, key: string, shiftKey = false): boolean {
	return target.dispatchEvent(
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

function dispatchTouch(
	target: Element,
	type: "touchcancel" | "touchend" | "touchmove" | "touchstart",
	touches: Array<{ clientX: number; clientY: number }>,
): void {
	const event = new Event(type, { bubbles: true, cancelable: true }) as TouchEvent;
	Object.defineProperties(event, {
		touches: { value: touches },
		changedTouches: { value: type === "touchend" ? [{ clientX: 0, clientY: 0 }] : [] },
	});
	target.dispatchEvent(event);
}

describe("ContextMenu", () => {
	it("prevents the native context menu and opens at right click", async () => {
		const onOpenChange = vi.fn();
		const trigger = mountContextMenu({ onOpenChange });
		const eventResult = openAt(trigger);

		expect(eventResult).toBe(false);
		const popup = document.querySelector<HTMLElement>('[role="menu"]');
		await vi.waitFor(() => expect(document.activeElement).toBe(popup));
		expect(
			Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).some(
				(item) => document.activeElement === item,
			),
		).toBe(false);
		expect(trigger.getAttribute("aria-expanded")).toBe("true");
		expect(trigger.getAttribute("aria-controls")).toBe(popup?.id);
		expect(popup?.getAttribute("aria-labelledby")).toBe(trigger.id);
		expect(onOpenChange).toHaveBeenLastCalledWith(true);
		expect(trigger.hasAttribute("tabindex")).toBe(false);
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]");
		expect(backdrop).not.toBeNull();
		expect(backdrop?.style.clipPath).toBe("");
	});

	it("keeps ContextMenu modal and traps focus within its logical submenu tree", async () => {
		const outside = document.createElement("button");
		outside.dataset.contextMenuTestOutside = "";
		document.body.append(outside);
		const trigger = mountContextMenu();
		openAt(trigger);
		const popup = document.querySelector<HTMLElement>('[role="menu"]');
		await vi.waitFor(() => expect(document.activeElement).toBe(popup));

		expect(outside.inert).toBe(true);
		expect(outside.getAttribute("aria-hidden")).toBe("true");
		outside.inert = false;
		outside.removeAttribute("aria-hidden");
		outside.focus();
		expect(document.activeElement).toBe(popup);
	});

	it("opens from a single-finger long press and cancels after movement", async () => {
		vi.useFakeTimers();
		const trigger = mountContextMenu();

		dispatchTouch(trigger, "touchstart", [{ clientX: 40, clientY: 60 }]);
		dispatchTouch(trigger, "touchmove", [{ clientX: 60, clientY: 60 }]);
		await vi.advanceTimersByTimeAsync(500);
		expect(document.querySelector('[role="menu"]')).toBeNull();
		dispatchTouch(trigger, "touchstart", [
			{ clientX: 40, clientY: 60 },
			{ clientX: 45, clientY: 65 },
		]);
		await vi.advanceTimersByTimeAsync(500);
		expect(document.querySelector('[role="menu"]')).toBeNull();

		dispatchTouch(trigger, "touchstart", [{ clientX: 80, clientY: 100 }]);
		await vi.advanceTimersByTimeAsync(500);
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
		expect(trigger.style.getPropertyValue("-webkit-touch-callout")).toBe("none");
	});

	it("does not open from a normal click", () => {
		const trigger = mountContextMenu();
		trigger.click();
		expect(document.querySelector('[role="menu"]')).toBeNull();
	});

	it("does not claim contextmenu events above a closed trigger", () => {
		const trigger = mountContextMenu();
		trigger.getBoundingClientRect = () => new DOMRect(0, 0, 500, 400);
		const outside = document.createElement("div");
		document.body.append(outside);

		const eventResult = outside.dispatchEvent(
			new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
				clientX: 100,
				clientY: 80,
			}),
		);

		expect(eventResult).toBe(true);
		expect(document.querySelector('[role="menu"]')).toBeNull();
		outside.remove();
	});

	it("opens from Shift+F10 and restores focus to the trigger on Escape", async () => {
		const trigger = mountContextMenu();
		trigger.focus();
		const eventResult = keyDown(trigger, "F10", true);
		expect(eventResult).toBe(false);
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(document.querySelector('[role="menu"]')),
		);

		keyDown(document, "Escape");
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("supports the dedicated ContextMenu keyboard key", async () => {
		const trigger = mountContextMenu();
		trigger.focus();
		keyDown(trigger, "ContextMenu");
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(document.querySelector('[role="menu"]')),
		);
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
	});

	it("inherits typeahead navigation from the menu popup", async () => {
		const trigger = mountContextMenu();
		openAt(trigger);
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(document.querySelector('[role="menu"]')),
		);

		keyDown(document.activeElement!, "p");
		expect(document.activeElement?.textContent).toBe("Paste");
	});

	it("selects an item and restores the previously focused element", async () => {
		const previouslyFocused = document.createElement("button");
		previouslyFocused.textContent = "Previous";
		document.body.append(previouslyFocused);
		previouslyFocused.focus();
		const trigger = mountContextMenu();
		openAt(trigger);
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(document.querySelector('[role="menu"]')),
		);

		Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'))
			.find((item) => item.textContent === "Paste")
			?.click();
		await flushMicrotasks();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(previouslyFocused);
		previouslyFocused.remove();
	});

	it("lets a prevented trigger handler suppress the custom menu", () => {
		const trigger = mountContextMenu({}, (event) => event.preventDefault());
		openAt(trigger);
		expect(document.querySelector('[role="menu"]')).toBeNull();
	});

	it("repositions an already open menu for a later right click", async () => {
		vi.spyOn(document.documentElement, "clientWidth", "get").mockReturnValue(1024);
		vi.spyOn(document.documentElement, "clientHeight", "get").mockReturnValue(768);
		vi.spyOn(window, "innerWidth", "get").mockReturnValue(1024);
		vi.spyOn(window, "innerHeight", "get").mockReturnValue(768);
		const trigger = mountContextMenu();
		trigger.getBoundingClientRect = () => new DOMRect(0, 0, 500, 400);
		openAt(trigger, 100, 80);
		const popup = document.querySelector<HTMLElement>('[role="menu"]');
		const positioner = popup?.parentElement;
		await vi.waitFor(() => expect(positioner?.style.visibility).toBe("visible"));
		const firstPosition = positioner?.style.transform;

		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;
		backdrop.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 2,
				cancelable: true,
				isPrimary: true,
				pointerId: 1,
				pointerType: "mouse",
				clientX: 300,
				clientY: 220,
			}),
		);
		await flushMicrotasks();
		const eventResult = openAt(trigger, 300, 220);
		expect(eventResult).toBe(false);
		await vi.waitFor(() => {
			const nextPositioner = document.querySelector<HTMLElement>('[role="menu"]')?.parentElement;
			expect(nextPositioner?.style.transform).not.toBe(firstPosition);
		});
	});

	it("leaves a contextmenu on a popup item to the browser even above the Trigger bounds", async () => {
		const trigger = mountContextMenu();
		trigger.getBoundingClientRect = () => new DOMRect(0, 0, 500, 400);
		openAt(trigger, 100, 80);
		await flushMicrotasks();
		const positioner = document.querySelector<HTMLElement>('[role="menu"]')?.parentElement;
		const initialTransform = positioner?.style.transform;
		const item = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
			(candidate) => candidate.textContent === "Cut",
		)!;

		const eventResult = item.dispatchEvent(
			new MouseEvent("contextmenu", {
				bubbles: true,
				button: 2,
				cancelable: true,
				clientX: 120,
				clientY: 100,
			}),
		);

		expect(eventResult).toBe(true);
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
		expect(positioner?.style.transform).toBe(initialTransform);
	});

	it("blocks the native context menu on its Internal Backdrop without reanchoring", async () => {
		const trigger = mountContextMenu();
		openAt(trigger, 100, 80);
		await flushMicrotasks();
		const positioner = document.querySelector<HTMLElement>('[role="menu"]')?.parentElement;
		const initialTransform = positioner?.style.transform;
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;

		const eventResult = backdrop.dispatchEvent(
			new MouseEvent("contextmenu", {
				bubbles: true,
				button: 2,
				cancelable: true,
				clientX: 300,
				clientY: 220,
			}),
		);

		expect(eventResult).toBe(false);
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
		expect(positioner?.style.transform).toBe(initialTransform);
	});

	it.each([false, true])(
		"preserves the original return focus when repositioning (keepMounted=%s)",
		async (keepMounted) => {
			const previouslyFocused = document.createElement("button");
			previouslyFocused.textContent = "Previous";
			document.body.append(previouslyFocused);
			previouslyFocused.focus();
			const trigger = mountContextMenu({}, undefined, undefined, keepMounted);
			trigger.getBoundingClientRect = () => new DOMRect(0, 0, 500, 400);
			openAt(trigger, 100, 80);
			await vi.waitFor(() =>
				expect(document.activeElement).toBe(document.querySelector('[role="menu"]')),
			);

			const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;
			backdrop.dispatchEvent(
				new PointerEvent("pointerdown", {
					bubbles: true,
					button: 2,
					isPrimary: true,
					pointerId: 1,
					pointerType: "mouse",
					clientX: 300,
					clientY: 220,
				}),
			);
			await flushMicrotasks();
			openAt(trigger, 300, 220);
			await vi.waitFor(() => {
				const popup = document.querySelector<HTMLElement>('[role="menu"]:not([hidden])');
				expect(document.activeElement).toBe(popup);
			});

			Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'))
				.find(
					(item) =>
						item.textContent === "Paste" && !item.closest<HTMLElement>('[role="menu"]')?.hidden,
				)
				?.click();
			await flushMicrotasks();
			expect(document.activeElement).toBe(previouslyFocused);
			previouslyFocused.remove();
		},
	);

	it("allows the native context menu outside the trigger while already open", async () => {
		const trigger = mountContextMenu();
		trigger.getBoundingClientRect = () => new DOMRect(0, 0, 200, 120);
		openAt(trigger, 100, 80);
		await flushMicrotasks();
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;
		const outside = document.createElement("div");
		document.body.append(outside);
		backdrop.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 2,
				isPrimary: true,
				pointerId: 1,
				pointerType: "mouse",
			}),
		);
		await flushMicrotasks();

		const eventResult = outside.dispatchEvent(
			new MouseEvent("contextmenu", {
				bubbles: true,
				cancelable: true,
				clientX: 400,
				clientY: 300,
			}),
		);

		expect(eventResult).toBe(true);
		expect(document.querySelector('[role="menu"]')).toBeNull();
		outside.remove();
	});

	it("closes an open root ContextMenu when a peer opens in the same scope", async () => {
		const onFirstOpenChange = vi.fn();
		dispose = render(
			() => (
				<>
					<ContextMenu.Root onOpenChange={onFirstOpenChange}>
						<ContextMenu.Trigger>First target</ContextMenu.Trigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup>
									<ContextMenu.Item>First action</ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.Root>
					<ContextMenu.Root>
						<ContextMenu.Trigger>Second target</ContextMenu.Trigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup>
									<ContextMenu.Item>Second action</ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.Root>
				</>
			),
			container,
		);
		const triggers = Array.from(container.querySelectorAll<HTMLElement>("div"));
		const firstTrigger = triggers.find((element) => element.textContent === "First target")!;
		const secondTrigger = triggers.find((element) => element.textContent === "Second target")!;
		firstTrigger.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
		secondTrigger.getBoundingClientRect = () => new DOMRect(200, 0, 100, 100);

		openAt(firstTrigger, 40, 40);
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("First action"));
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;
		backdrop.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 2,
				isPrimary: true,
				pointerId: 1,
				pointerType: "mouse",
				clientX: 240,
				clientY: 40,
			}),
		);
		await flushMicrotasks();
		const eventResult = openAt(secondTrigger, 240, 40);
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Second action"));

		expect(eventResult).toBe(false);
		expect(firstTrigger.getAttribute("aria-expanded")).toBe("false");
		expect(secondTrigger.getAttribute("aria-expanded")).toBe("true");
		expect(document.querySelectorAll('[role="menu"]')).toHaveLength(1);
		expect(onFirstOpenChange).toHaveBeenLastCalledWith(false);
	});

	it.each([false, true])(
		"restores external focus after switching between peers (keepMounted=%s)",
		async (keepMounted) => {
			const previouslyFocused = document.createElement("button");
			previouslyFocused.textContent = "Previous";
			document.body.append(previouslyFocused);
			previouslyFocused.focus();
			dispose = render(
				() => (
					<>
						<ContextMenu.Root>
							<ContextMenu.Trigger>First target</ContextMenu.Trigger>
							<ContextMenu.Portal keepMounted={keepMounted}>
								<ContextMenu.Positioner>
									<ContextMenu.Popup>
										<ContextMenu.Item>First action</ContextMenu.Item>
									</ContextMenu.Popup>
								</ContextMenu.Positioner>
							</ContextMenu.Portal>
						</ContextMenu.Root>
						<ContextMenu.Root>
							<ContextMenu.Trigger>Second target</ContextMenu.Trigger>
							<ContextMenu.Portal keepMounted={keepMounted}>
								<ContextMenu.Positioner>
									<ContextMenu.Popup>
										<ContextMenu.Item>Second action</ContextMenu.Item>
									</ContextMenu.Popup>
								</ContextMenu.Positioner>
							</ContextMenu.Portal>
						</ContextMenu.Root>
					</>
				),
				container,
			);
			const triggers = Array.from(container.querySelectorAll<HTMLElement>("div"));
			const firstTrigger = triggers.find((element) => element.textContent === "First target")!;
			const secondTrigger = triggers.find((element) => element.textContent === "Second target")!;
			firstTrigger.getBoundingClientRect = () => new DOMRect(0, 0, 100, 100);
			secondTrigger.getBoundingClientRect = () => new DOMRect(200, 0, 100, 100);

			openAt(firstTrigger, 40, 40);
			await vi.waitFor(() => expect(document.activeElement?.getAttribute("role")).toBe("menu"));
			const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;
			backdrop.dispatchEvent(
				new PointerEvent("pointerdown", {
					bubbles: true,
					button: 2,
					isPrimary: true,
					pointerId: 1,
					pointerType: "mouse",
					clientX: 240,
					clientY: 40,
				}),
			);
			await flushMicrotasks();
			openAt(secondTrigger, 240, 40);
			await vi.waitFor(() => {
				const popup = Array.from(document.querySelectorAll<HTMLElement>('[role="menu"]')).find(
					(element) => !element.hidden && element.textContent === "Second action",
				);
				expect(document.activeElement).toBe(popup);
			});

			Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]'))
				.find((item) => item.textContent === "Second action")
				?.click();
			await flushMicrotasks();
			expect(document.activeElement).toBe(previouslyFocused);
			previouslyFocused.remove();
		},
	);

	it("selects an item when a held right press is released after moving", async () => {
		const onCutClick = vi.fn();
		const trigger = mountContextMenu({}, undefined, onCutClick);
		trigger.getBoundingClientRect = () => new DOMRect(0, 0, 500, 400);
		trigger.dispatchEvent(
			new MouseEvent("contextmenu", {
				bubbles: true,
				button: 2,
				cancelable: true,
				clientX: 100,
				clientY: 80,
			}),
		);
		await flushMicrotasks();
		const item = Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"]')).find(
			(candidate) => candidate.textContent === "Cut",
		)!;

		item.dispatchEvent(
			new MouseEvent("mouseup", {
				bubbles: true,
				button: 2,
				clientX: 130,
				clientY: 120,
			}),
		);
		await flushMicrotasks();

		expect(onCutClick).toHaveBeenCalledTimes(1);
		expect(document.querySelector('[role="menu"]')).toBeNull();
	});

	it("keeps the menu open when the opening right press is released in place", async () => {
		const onCutClick = vi.fn();
		const trigger = mountContextMenu({}, undefined, onCutClick);
		trigger.getBoundingClientRect = () => new DOMRect(0, 0, 500, 400);
		trigger.dispatchEvent(
			new MouseEvent("contextmenu", {
				bubbles: true,
				button: 2,
				clientX: 100,
				clientY: 80,
			}),
		);
		await flushMicrotasks();
		const backdrop = document.querySelector<HTMLElement>("[data-overlay-internal-backdrop]")!;

		backdrop.dispatchEvent(
			new MouseEvent("mouseup", {
				bubbles: true,
				button: 2,
				clientX: 100,
				clientY: 80,
			}),
		);
		await flushMicrotasks();

		expect(onCutClick).not.toHaveBeenCalled();
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
	});

	it("reuses nested menu keyboard behavior and closes the whole tree on selection", async () => {
		const onNestedClick = vi.fn();
		dispose = render(
			() => (
				<ContextMenu.Root>
					<ContextMenu.Trigger>Nested context target</ContextMenu.Trigger>
					<ContextMenu.Portal>
						<ContextMenu.Positioner>
							<ContextMenu.Popup>
								<ContextMenu.Item>Cut</ContextMenu.Item>
								<ContextMenu.SubmenuRoot>
									<ContextMenu.SubmenuTrigger>Share ▶</ContextMenu.SubmenuTrigger>
									<ContextMenu.Portal>
										<ContextMenu.Positioner>
											<ContextMenu.Popup>
												<ContextMenu.Item onClick={onNestedClick}>Copy link</ContextMenu.Item>
											</ContextMenu.Popup>
										</ContextMenu.Positioner>
									</ContextMenu.Portal>
								</ContextMenu.SubmenuRoot>
							</ContextMenu.Popup>
						</ContextMenu.Positioner>
					</ContextMenu.Portal>
				</ContextMenu.Root>
			),
			container,
		);
		const trigger = Array.from(container.querySelectorAll<HTMLElement>("div")).find(
			(element) => element.textContent === "Nested context target",
		)!;
		trigger.focus();
		openAt(trigger);
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(document.querySelector('[role="menu"]')),
		);

		keyDown(document.activeElement!, "ArrowDown");
		keyDown(document.activeElement!, "ArrowDown");
		keyDown(document.activeElement!, "ArrowRight");
		await vi.waitFor(() => expect(document.activeElement?.textContent).toBe("Copy link"));
		keyDown(document.activeElement!, "Enter");
		await flushMicrotasks();

		expect(onNestedClick).toHaveBeenCalledOnce();
		expect(document.querySelector('[role="menu"]')).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("reuses checkbox and radio selection behavior", async () => {
		const onCheckedChange = vi.fn();
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<ContextMenu.Root>
					<ContextMenu.Trigger>Selectable context target</ContextMenu.Trigger>
					<ContextMenu.Portal>
						<ContextMenu.Positioner>
							<ContextMenu.Popup>
								<ContextMenu.CheckboxItem onCheckedChange={onCheckedChange}>
									<ContextMenu.CheckboxItemIndicator>✓</ContextMenu.CheckboxItemIndicator>
									Show details
								</ContextMenu.CheckboxItem>
								<ContextMenu.RadioGroup defaultValue="list" onValueChange={onValueChange}>
									<ContextMenu.RadioItem value="list">List view</ContextMenu.RadioItem>
									<ContextMenu.RadioItem value="grid">Grid view</ContextMenu.RadioItem>
								</ContextMenu.RadioGroup>
							</ContextMenu.Popup>
						</ContextMenu.Positioner>
					</ContextMenu.Portal>
				</ContextMenu.Root>
			),
			container,
		);
		const trigger = Array.from(container.querySelectorAll<HTMLElement>("div")).find(
			(element) => element.textContent === "Selectable context target",
		)!;
		openAt(trigger);
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(document.querySelector('[role="menu"]')),
		);

		keyDown(document.activeElement!, "ArrowDown");
		keyDown(document.activeElement!, "Enter");
		expect(onCheckedChange).toHaveBeenCalledWith(true);
		expect(document.activeElement?.getAttribute("aria-checked")).toBe("true");
		keyDown(document.activeElement!, "ArrowDown");
		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.textContent).toBe("Grid view");
		keyDown(document.activeElement!, "Enter");

		expect(onValueChange).toHaveBeenCalledWith("grid");
		expect(document.activeElement?.getAttribute("aria-checked")).toBe("true");
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
	});

	it("reuses labelled groups and navigational link items", async () => {
		const onLinkClick = vi.fn((event: MouseEvent) => event.preventDefault());
		dispose = render(
			() => (
				<ContextMenu.Root>
					<ContextMenu.Trigger>Grouped context target</ContextMenu.Trigger>
					<ContextMenu.Portal>
						<ContextMenu.Positioner>
							<ContextMenu.Popup>
								<ContextMenu.Group>
									<ContextMenu.GroupLabel>Navigation</ContextMenu.GroupLabel>
									<ContextMenu.LinkItem href="/projects" onClick={onLinkClick}>
										Projects
									</ContextMenu.LinkItem>
								</ContextMenu.Group>
							</ContextMenu.Popup>
						</ContextMenu.Positioner>
					</ContextMenu.Portal>
				</ContextMenu.Root>
			),
			container,
		);
		const trigger = Array.from(container.querySelectorAll<HTMLElement>("div")).find(
			(element) => element.textContent === "Grouped context target",
		)!;
		openAt(trigger);
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(document.querySelector('[role="menu"]')),
		);
		const group = document.querySelector<HTMLElement>('[role="group"]')!;
		const label = Array.from(document.querySelectorAll<HTMLElement>("div")).find(
			(element) => element.textContent === "Navigation",
		)!;

		expect(group.getAttribute("aria-labelledby")).toBe(label.id);
		keyDown(document.activeElement!, "ArrowDown");
		expect(document.activeElement?.tagName).toBe("A");
		keyDown(document.activeElement!, "Enter");
		expect(onLinkClick).toHaveBeenCalledOnce();
		expect(document.querySelector('[role="menu"]')).not.toBeNull();
	});
});
