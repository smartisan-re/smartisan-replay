// Behavioral contracts adapted from Base UI v1.7.0 Drawer tests.
// See LICENSE.base-ui.txt in this directory.
import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Drawer } from "./index.ts";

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
	document.querySelectorAll("[data-drawer-test-outside]").forEach((element) => element.remove());
	vi.restoreAllMocks();
});

function buttonWithText(text: string): HTMLButtonElement | undefined {
	return Array.from(document.querySelectorAll("button")).find(
		(button) => button.textContent === text,
	);
}

function pressEscape(): void {
	document.dispatchEvent(
		new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "Escape" }),
	);
}

function pointerClick(target: Element): void {
	target.dispatchEvent(
		new PointerEvent("pointerdown", {
			bubbles: true,
			button: 0,
			buttons: 1,
			isPrimary: true,
			pointerId: 1,
			pointerType: "mouse",
		}),
	);
	target.dispatchEvent(
		new PointerEvent("pointerup", {
			bubbles: true,
			button: 0,
			isPrimary: true,
			pointerId: 1,
			pointerType: "mouse",
		}),
	);
	target.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, detail: 1 }));
}

async function flushMicrotasks(): Promise<void> {
	await Promise.resolve();
	await Promise.resolve();
}

function mountDrawer(rootProps: Drawer.Root.Props = {}): HTMLButtonElement {
	dispose = render(
		() => (
			<Drawer.Root {...rootProps}>
				<Drawer.Trigger>Open drawer</Drawer.Trigger>
				<Drawer.Portal data-testid="portal">
					<Drawer.Backdrop data-testid="backdrop" />
					<Drawer.Viewport data-testid="viewport">
						<Drawer.Popup data-testid="popup">
							<Drawer.Title>Drawer title</Drawer.Title>
							<Drawer.Description>Drawer description</Drawer.Description>
							<button type="button">First action</button>
							<Drawer.Close>Close drawer</Drawer.Close>
						</Drawer.Popup>
					</Drawer.Viewport>
				</Drawer.Portal>
			</Drawer.Root>
		),
		container,
	);

	const trigger = buttonWithText("Open drawer");
	if (!trigger) throw new Error("Drawer trigger did not render");
	return trigger;
}

describe("Drawer", () => {
	it("opens, labels and focuses the popup, and closes", async () => {
		const onOpenChange = vi.fn();
		const trigger = mountDrawer({ onOpenChange });

		trigger.click();
		await vi.waitFor(() =>
			expect(document.activeElement).toBe(
				document.querySelector<HTMLElement>("[data-testid=popup]"),
			),
		);

		const popup = document.querySelector<HTMLElement>("[role=dialog]");
		const title = document.querySelector<HTMLElement>("h2");
		const description = document.querySelector<HTMLElement>("p");
		const portal = document.querySelector<HTMLElement>("[data-testid=portal]");
		expect(portal?.parentElement).toBe(document.body);
		expect(popup?.getAttribute("aria-modal")).toBe("true");
		expect(popup?.getAttribute("aria-labelledby")).toBe(title?.id);
		expect(popup?.getAttribute("aria-describedby")).toBe(description?.id);
		expect(trigger.getAttribute("aria-controls")).toBe(popup?.id);
		expect(trigger.getAttribute("aria-expanded")).toBe("true");
		expect(onOpenChange).toHaveBeenLastCalledWith(true);

		buttonWithText("Close drawer")?.click();
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);
		expect(trigger.getAttribute("aria-expanded")).toBe("false");
		expect(onOpenChange).toHaveBeenLastCalledWith(false);
	});

	it("passes ref-only initial and final focus targets through Drawer.Popup", async () => {
		let initialTarget: HTMLButtonElement | undefined;
		let finalTarget: HTMLButtonElement | undefined;
		dispose = render(
			() => (
				<div>
					<button ref={(element) => (finalTarget = element)}>Drawer final target</button>
					<Drawer.Root>
						<Drawer.Trigger>Open focused drawer</Drawer.Trigger>
						<Drawer.Portal>
							<Drawer.Viewport>
								<Drawer.Popup initialFocus={() => initialTarget} finalFocus={() => finalTarget}>
									<button type="button">First drawer action</button>
									<button ref={(element) => (initialTarget = element)}>
										Drawer initial target
									</button>
									<Drawer.Close>Close focused drawer</Drawer.Close>
								</Drawer.Popup>
							</Drawer.Viewport>
						</Drawer.Portal>
					</Drawer.Root>
				</div>
			),
			container,
		);

		buttonWithText("Open focused drawer")?.click();
		await vi.waitFor(() => expect(document.activeElement).toBe(initialTarget));

		buttonWithText("Close focused drawer")?.click();
		await flushMicrotasks();
		expect(document.activeElement).toBe(finalTarget);
	});

	it("stops composite navigation keys from escaping the popup", () => {
		const handleKeyDown = vi.fn();
		dispose = render(
			() => (
				<div onKeyDown={handleKeyDown}>
					<Drawer.Root defaultOpen>
						<Drawer.Viewport>
							<Drawer.Popup>
								<input aria-label="Field" />
							</Drawer.Popup>
						</Drawer.Viewport>
					</Drawer.Root>
				</div>
			),
			container,
		);

		const field = document.querySelector<HTMLInputElement>('[aria-label="Field"]');
		if (!field) throw new Error("Drawer field did not render");
		field.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowDown" }));
		expect(handleKeyDown).not.toHaveBeenCalled();

		field.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "a" }));
		expect(handleKeyDown).toHaveBeenCalledOnce();
	});

	it("closes on Escape and an intentional backdrop click", async () => {
		const trigger = mountDrawer();
		trigger.click();
		await flushMicrotasks();

		pressEscape();
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);

		trigger.click();
		await flushMicrotasks();
		const backdrop = document.querySelector("[data-testid=backdrop]");
		if (!backdrop) throw new Error("Drawer backdrop did not render");
		pointerClick(backdrop);
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
		expect(document.activeElement).toBe(trigger);
	});

	it("does not pointer-dismiss when disablePointerDismissal is true", async () => {
		const trigger = mountDrawer({ disablePointerDismissal: true });
		trigger.click();
		await flushMicrotasks();

		const backdrop = document.querySelector("[data-testid=backdrop]");
		if (!backdrop) throw new Error("Drawer backdrop did not render");
		pointerClick(backdrop);
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).not.toBeNull();

		pressEscape();
		await flushMicrotasks();
		expect(document.querySelector("[role=dialog]")).toBeNull();
	});

	it("respects controlled state", () => {
		const onOpenChange = vi.fn();
		const trigger = mountDrawer({ open: false, onOpenChange });
		trigger.click();

		expect(onOpenChange).toHaveBeenCalledWith(true);
		expect(document.querySelector("[role=dialog]")).toBeNull();
	});

	it("reacts to externally controlled state changes", async () => {
		const [open, setOpen] = createSignal(false);
		dispose = render(
			() => (
				<Drawer.Root open={open()} onOpenChange={setOpen}>
					<Drawer.Trigger>Open controlled</Drawer.Trigger>
					<Drawer.Portal>
						<Drawer.Viewport>
							<Drawer.Popup>
								<button type="button">Controlled action</button>
							</Drawer.Popup>
						</Drawer.Viewport>
					</Drawer.Portal>
				</Drawer.Root>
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

	it("locks scrolling and isolates content outside the portal", async () => {
		const outside = document.createElement("button");
		outside.dataset.drawerTestOutside = "";
		outside.setAttribute("aria-hidden", "false");
		document.body.append(outside);
		document.body.style.overflow = "auto";
		const trigger = mountDrawer();

		trigger.click();
		await flushMicrotasks();
		expect(document.body.style.overflow).toBe("hidden");
		expect(outside.inert).toBe(true);
		expect(outside.getAttribute("aria-hidden")).toBe("true");

		buttonWithText("Close drawer")?.click();
		await flushMicrotasks();
		expect(document.body.style.overflow).toBe("auto");
		expect(outside.inert).toBe(false);
		expect(outside.getAttribute("aria-hidden")).toBe("false");
		document.body.style.overflow = "";
	});

	it("keeps closed portal content mounted and mirrors transition state", async () => {
		const [open, setOpen] = createSignal(false);
		dispose = render(
			() => (
				<Drawer.Root open={open()} onOpenChange={setOpen}>
					<Drawer.Portal keepMounted data-testid="kept-portal">
						<Drawer.Backdrop data-testid="kept-backdrop" />
						<Drawer.Viewport data-testid="kept-viewport">
							<Drawer.Popup data-testid="kept-popup" />
						</Drawer.Viewport>
					</Drawer.Portal>
				</Drawer.Root>
			),
			container,
		);

		const parts = ["kept-backdrop", "kept-viewport", "kept-popup"].map((testId) => {
			const element = document.querySelector<HTMLElement>(`[data-testid=${testId}]`);
			if (!element) throw new Error(`${testId} did not render`);
			return element;
		});

		for (const part of parts) {
			expect(part.hidden).toBe(true);
			expect(part.hasAttribute("data-closed")).toBe(true);
		}

		setOpen(true);
		await flushMicrotasks();
		for (const part of parts) {
			expect(part.hidden).toBe(false);
			expect(part.hasAttribute("data-open")).toBe(true);
		}

		setOpen(false);
		await vi.waitFor(() => {
			for (const part of parts) expect(part.hidden).toBe(true);
		});
		expect(document.querySelector("[data-testid=kept-portal]")).not.toBeNull();
	});

	it("exposes the configured swipe direction on the popup", async () => {
		dispose = render(
			() => (
				<Drawer.Root defaultOpen swipeDirection="left">
					<Drawer.Portal>
						<Drawer.Viewport>
							<Drawer.Popup data-testid="popup" />
						</Drawer.Viewport>
					</Drawer.Portal>
				</Drawer.Root>
			),
			container,
		);

		expect(
			document.querySelector("[data-testid=popup]")?.getAttribute("data-swipe-direction"),
		).toBe("left");
	});

	it("marks Drawer.Content internally without exposing public swipe-ignore attributes", () => {
		dispose = render(
			() => (
				<Drawer.Root defaultOpen>
					<Drawer.Portal>
						<Drawer.Viewport>
							<Drawer.Popup>
								<Drawer.Content data-testid="content">Content</Drawer.Content>
							</Drawer.Popup>
						</Drawer.Viewport>
					</Drawer.Portal>
				</Drawer.Root>
			),
			container,
		);

		const content = document.querySelector("[data-testid=content]");
		expect(content?.getAttribute("data-drawer-content")).toBe("");
		expect(content?.hasAttribute("data-swipe-ignore")).toBe(false);
		expect(content?.hasAttribute("data-base-ui-swipe-ignore")).toBe(false);
	});
});
