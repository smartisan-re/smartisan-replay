import { createSignal, type JSX } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Window } from "../Window/index.ts";
import { Popover } from "./index.ts";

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
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

function mountPopover(rootProps: Popover.Root.Props = {}) {
	dispose = render(
		() => (
			<Popover.Root {...rootProps}>
				<Popover.Trigger>Open popover</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner side="bottom" align="start" sideOffset={8}>
						<Popover.Arrow style={{ width: "8px", height: "8px" }} />
						<Popover.Popup>
							<Popover.Title>Popover title</Popover.Title>
							<Popover.Description>Popover description</Popover.Description>
							<button type="button">Focusable action</button>
							<Popover.Close>Close popover</Popover.Close>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		),
		container,
	);

	const trigger = container.querySelector("button");
	if (!trigger) throw new Error("Popover trigger did not render");
	return trigger;
}

function mountNestedPopovers() {
	dispose = render(
		() => (
			<Popover.Root>
				<Popover.Trigger>Open parent</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner>
						<Popover.Popup aria-label="Parent popup">
							<Popover.Root>
								<Popover.Trigger>Open child</Popover.Trigger>
								<Popover.Portal>
									<Popover.Positioner>
										<Popover.Popup aria-label="Child popup">
											<button type="button">Child action</button>
										</Popover.Popup>
									</Popover.Positioner>
								</Popover.Portal>
							</Popover.Root>
							<button type="button">Parent action</button>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		),
		container,
	);

	const parentTrigger = Array.from(document.querySelectorAll("button")).find(
		(button) => button.textContent === "Open parent",
	);
	if (!parentTrigger) throw new Error("Parent trigger did not render");
	return parentTrigger;
}

async function flushMicrotasks() {
	await Promise.resolve();
	await Promise.resolve();
}

function pressEscape() {
	document.dispatchEvent(
		new KeyboardEvent("keydown", {
			bubbles: true,
			cancelable: true,
			key: "Escape",
		}),
	);
}

describe("Popover", () => {
	it("exposes the final side after collision flipping", async () => {
		dispose = render(
			() => (
				<Window.OverlayScope style={{ width: "400px", height: "300px" }}>
					<Window.Viewport
						ref={(element) => {
							Object.defineProperties(element, {
								clientWidth: { configurable: true, value: 400 },
								clientHeight: { configurable: true, value: 300 },
							});
							element.getBoundingClientRect = () => new DOMRect(0, 0, 400, 300);
						}}
					>
						<Popover.Root defaultOpen>
							<Popover.Trigger
								ref={(element) => {
									element.getBoundingClientRect = () => new DOMRect(180, 280, 20, 20);
								}}
							>
								Bottom trigger
							</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner
									side="bottom"
									data-testid="flipped-positioner"
									ref={(element) => {
										Object.defineProperties(element, {
											offsetWidth: { configurable: true, value: 100 },
											offsetHeight: { configurable: true, value: 80 },
										});
										element.getBoundingClientRect = () => new DOMRect(0, 0, 100, 80);
									}}
								>
									<Popover.Popup>Flipped popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);

		const positioner = document.querySelector<HTMLElement>("[data-testid=flipped-positioner]");
		const popup = document.querySelector<HTMLElement>("[role=dialog]");
		await vi.waitFor(() => expect(positioner?.getAttribute("data-side")).toBe("top"));
		expect(popup?.getAttribute("data-side")).toBe("top");
	});

	it("remeasures its anchor when an ancestor scrolls", async () => {
		let anchorX = 20;
		const readAnchorRect = vi.fn(() => new DOMRect(anchorX, 10, 20, 20));
		dispose = render(
			() => (
				<Window.OverlayScope style={{ width: "1000px", height: "800px" }}>
					<Window.Viewport
						style={{ width: "1000px", height: "800px" }}
						ref={(element) => {
							Object.defineProperties(element, {
								clientWidth: { configurable: true, value: 1000 },
								clientHeight: { configurable: true, value: 800 },
							});
							element.getBoundingClientRect = () => new DOMRect(0, 0, 1000, 800);
						}}
					>
						<Popover.Root defaultOpen>
							<Popover.Trigger
								ref={(element) => {
									element.getBoundingClientRect = readAnchorRect;
								}}
							>
								Moving trigger
							</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner side="bottom" align="start">
									<Popover.Popup>Tracked popup</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					</Window.Viewport>
				</Window.OverlayScope>
			),
			container,
		);

		const positioner = document.querySelector<HTMLElement>('[role="presentation"]');
		await vi.waitFor(() => expect(positioner?.style.visibility).toBe("visible"));
		const initialRectReads = readAnchorRect.mock.calls.length;

		anchorX = 120;
		window.dispatchEvent(new Event("scroll"));
		await vi.waitFor(() => {
			expect(readAnchorRect.mock.calls.length).toBeGreaterThan(initialRectReads);
		});
	});

	it("opens by trigger click and closes by close button", async () => {
		const onOpenChange = vi.fn();
		const trigger = mountPopover({ onOpenChange });

		trigger.click();
		await flushMicrotasks();

		const popup = document.querySelector<HTMLElement>("[role=dialog]");
		expect(popup).not.toBeNull();
		expect(onOpenChange).toHaveBeenLastCalledWith(true);
		expect(trigger.getAttribute("aria-expanded")).toBe("true");
		await vi.waitFor(() => {
			expect(document.activeElement?.textContent).toBe("Focusable action");
		});

		const close = Array.from(document.querySelectorAll("button")).find(
			(button) => button.textContent === "Close popover",
		);
		close?.click();
		await flushMicrotasks();

		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
		expect(document.activeElement).toBe(trigger);
	});

	it("closes with Escape and restores focus to the trigger", async () => {
		const trigger = mountPopover();
		trigger.click();
		await flushMicrotasks();

		pressEscape();
		await flushMicrotasks();

		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("closes on an outside pointer press without restoring trigger focus", async () => {
		const trigger = mountPopover();
		const outsideButton = document.createElement("button");
		outsideButton.textContent = "Outside";
		document.body.append(outsideButton);
		trigger.click();
		await flushMicrotasks();

		outsideButton.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				cancelable: true,
				pointerId: 1,
			}),
		);
		outsideButton.focus();
		await flushMicrotasks();

		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement).toBe(outsideButton);
		outsideButton.remove();
	});

	it("ignores non-primary and non-main outside mouse presses", async () => {
		const trigger = mountPopover();
		const outside = document.createElement("button");
		document.body.append(outside);
		trigger.click();
		await flushMicrotasks();

		outside.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 2,
				isPrimary: true,
				pointerType: "mouse",
			}),
		);
		outside.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 0,
				isPrimary: false,
				pointerType: "mouse",
			}),
		);
		expect(document.querySelector("[role=dialog]")).not.toBeNull();

		outside.dispatchEvent(
			new PointerEvent("pointerdown", {
				bubbles: true,
				button: 0,
				isPrimary: true,
				pointerType: "mouse",
			}),
		);
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		outside.remove();
	});

	it("dismisses a touch outside only when the primary touch ends", async () => {
		const trigger = mountPopover();
		const outside = document.createElement("button");
		document.body.append(outside);
		trigger.click();
		await flushMicrotasks();

		for (const type of ["pointerdown", "pointerup"] as const) {
			outside.dispatchEvent(
				new PointerEvent(type, {
					bubbles: true,
					button: 0,
					isPrimary: true,
					pointerId: 9,
					pointerType: "touch",
				}),
			);
			if (type === "pointerdown") {
				expect(document.querySelector("[role=dialog]")).not.toBeNull();
			}
		}
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		outside.remove();
	});

	it("associates the title and description with the popup", async () => {
		const trigger = mountPopover();
		trigger.click();
		await flushMicrotasks();

		const popup = document.querySelector<HTMLElement>("[role=dialog]");
		const title = Array.from(document.querySelectorAll("h2")).find(
			(element) => element.textContent === "Popover title",
		);
		const description = Array.from(document.querySelectorAll("p")).find(
			(element) => element.textContent === "Popover description",
		);

		expect(popup?.getAttribute("aria-labelledby")).toBe(title?.id);
		expect(popup?.getAttribute("aria-describedby")).toBe(description?.id);
		expect(trigger.getAttribute("aria-controls")).toBe(popup?.id);
	});

	it("respects controlled state", () => {
		const onOpenChange = vi.fn();
		const trigger = mountPopover({ open: false, onOpenChange });

		trigger.click();

		expect(onOpenChange).toHaveBeenCalledWith(true);
		expect(document.querySelector("[role=dialog]")).toBeNull();
	});

	it("restores focus when externally controlled state closes the popover", async () => {
		const [open, setOpen] = createSignal(false);
		dispose = render(
			() => (
				<Popover.Root open={open()} onOpenChange={setOpen}>
					<Popover.Trigger>Open controlled popover</Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup>
								<button type="button">Controlled popover action</button>
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			),
			container,
		);
		const trigger = Array.from(document.querySelectorAll("button")).find(
			(button) => button.textContent === "Open controlled popover",
		)!;
		trigger.click();
		await vi.waitFor(() =>
			expect(document.activeElement?.textContent).toBe("Controlled popover action"),
		);

		setOpen(false);
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("does not open from a disabled trigger", () => {
		dispose = render(
			() => (
				<Popover.Root>
					<Popover.Trigger disabled>Open popover</Popover.Trigger>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup>Content</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			),
			container,
		);
		const trigger = container.querySelector("button");
		trigger?.click();

		expect(document.querySelector("[role=dialog]")).toBeNull();
	});

	it("allows trigger and close elements to be replaced through render", async () => {
		dispose = render(
			() => (
				<Popover.Root>
					<Popover.Trigger
						render={(renderProps) => (
							<div {...(renderProps as JSX.HTMLAttributes<HTMLDivElement>)}>Custom trigger</div>
						)}
					/>
					<Popover.Portal>
						<Popover.Positioner>
							<Popover.Popup>
								Content
								<Popover.Close
									render={(renderProps) => (
										<span {...(renderProps as JSX.HTMLAttributes<HTMLSpanElement>)}>
											Custom close
										</span>
									)}
								/>
							</Popover.Popup>
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			),
			container,
		);

		const trigger = Array.from(container.querySelectorAll("div")).find(
			(element) => element.textContent === "Custom trigger",
		);
		trigger?.click();
		await flushMicrotasks();

		expect(document.querySelector("[role=dialog]")).not.toBeNull();
		const close = Array.from(document.querySelectorAll("span")).find(
			(element) => element.textContent === "Custom close",
		);
		close?.click();
		await flushMicrotasks();

		expect(document.querySelector("[role=dialog]")).toBeNull();
	});

	it("positions the popup and exposes open state on its visual containers", async () => {
		const trigger = mountPopover();
		trigger.click();
		await flushMicrotasks();

		const popup = document.querySelector<HTMLElement>("[role=dialog]");
		const positioner = popup?.parentElement;
		const arrow = positioner?.querySelector<HTMLElement>("[aria-hidden=true]");

		expect(positioner?.style.position).toBe("absolute");
		await vi.waitFor(() => {
			expect(positioner?.style.visibility).toBe("visible");
		});
		expect(arrow?.style.position).toBe("absolute");
		expect(trigger.getAttributeNames().filter((name) => name.startsWith("data-"))).toEqual([]);
		expect(positioner?.hasAttribute("data-open")).toBe(true);
		expect(positioner?.inert).toBe(false);
		expect(popup?.hasAttribute("data-open")).toBe(true);
		expect(positioner?.getAttribute("data-side")).toMatch(/^(top|right|bottom|left)$/);
		expect(positioner?.getAttribute("data-align")).toMatch(/^(start|center|end)$/);
		for (const element of [popup, arrow]) {
			expect(element?.getAttribute("data-side")).toBe(positioner?.getAttribute("data-side"));
			expect(element?.getAttribute("data-align")).toBe(positioner?.getAttribute("data-align"));
		}
	});

	it("keeps closed visual containers hidden when the portal is kept mounted", () => {
		dispose = render(
			() => (
				<Popover.Root open={false}>
					<Popover.Trigger>Open kept popover</Popover.Trigger>
					<Popover.Portal keepMounted data-testid="kept-popover-portal">
						<Popover.Positioner data-testid="kept-popover-positioner">
							<Popover.Popup aria-label="Kept popover" />
						</Popover.Positioner>
					</Popover.Portal>
				</Popover.Root>
			),
			container,
		);

		const positioner = document.querySelector<HTMLElement>("[data-testid=kept-popover-positioner]");
		const popup = document.querySelector<HTMLElement>('[aria-label="Kept popover"]');
		expect(positioner?.inert).toBe(true);
		expect(document.querySelector("[data-testid=kept-popover-portal]")).not.toBeNull();
		for (const element of [positioner, popup]) {
			expect(element?.hidden).toBe(true);
			expect(element?.hasAttribute("data-closed")).toBe(true);
			expect(element?.hasAttribute("data-starting-style")).toBe(false);
			expect(element?.hasAttribute("data-ending-style")).toBe(false);
		}
	});

	it("dismisses nested popovers from the top of the overlay stack", async () => {
		const parentTrigger = mountNestedPopovers();
		parentTrigger.click();
		await flushMicrotasks();

		const childTrigger = Array.from(document.querySelectorAll("button")).find(
			(button) => button.textContent === "Open child",
		);
		childTrigger?.click();
		await flushMicrotasks();
		expect(document.querySelectorAll("[role=dialog]")).toHaveLength(2);

		pressEscape();
		await flushMicrotasks();
		expect(document.querySelector('[aria-label="Child popup"]')).toBeNull();
		expect(document.querySelector('[aria-label="Parent popup"]')).not.toBeNull();
		expect(document.activeElement).toBe(childTrigger);

		pressEscape();
		await flushMicrotasks();
		expect(document.querySelector('[aria-label="Parent popup"]')).toBeNull();
		expect(document.activeElement).toBe(parentTrigger);
	});

	it("keeps a parent open when pressing inside a child portal", async () => {
		const parentTrigger = mountNestedPopovers();
		parentTrigger.click();
		await flushMicrotasks();
		const childTrigger = Array.from(document.querySelectorAll("button")).find(
			(button) => button.textContent === "Open child",
		);
		childTrigger?.click();
		await flushMicrotasks();

		const childAction = Array.from(document.querySelectorAll("button")).find(
			(button) => button.textContent === "Child action",
		);
		childAction?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
		await flushMicrotasks();

		expect(document.querySelector('[aria-label="Child popup"]')).not.toBeNull();
		expect(document.querySelector('[aria-label="Parent popup"]')).not.toBeNull();
	});

	it("dismisses only the top layer on each outside press", async () => {
		const parentTrigger = mountNestedPopovers();
		parentTrigger.click();
		await flushMicrotasks();
		const childTrigger = Array.from(document.querySelectorAll("button")).find(
			(button) => button.textContent === "Open child",
		);
		childTrigger?.click();
		await flushMicrotasks();

		const parentAction = Array.from(document.querySelectorAll("button")).find(
			(button) => button.textContent === "Parent action",
		);
		parentAction?.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
		await flushMicrotasks();

		expect(document.querySelector('[aria-label="Child popup"]')).toBeNull();
		expect(document.querySelector('[aria-label="Parent popup"]')).not.toBeNull();

		document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
		await flushMicrotasks();
		expect(document.querySelector('[aria-label="Parent popup"]')).toBeNull();
	});

	it("dismisses on an outside press even when the target prevents its default action", async () => {
		const trigger = mountPopover();
		const outsideButton = document.createElement("button");
		outsideButton.addEventListener("pointerdown", (event) => event.preventDefault());
		document.body.append(outsideButton);
		trigger.click();
		await flushMicrotasks();

		outsideButton.dispatchEvent(
			new PointerEvent("pointerdown", { bubbles: true, cancelable: true }),
		);
		await flushMicrotasks();

		expect(document.querySelector("[role=dialog]")).toBeNull();
		outsideButton.remove();
	});
});
