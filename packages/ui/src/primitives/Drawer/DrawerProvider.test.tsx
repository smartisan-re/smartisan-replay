// Behavioral contracts adapted from Base UI v1.7.0 Drawer.Provider and Drawer.Indent tests.
// See LICENSE.base-ui.txt in this directory.
import { createSignal, Show } from "solid-js";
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
	vi.restoreAllMocks();
});

async function flushMicrotasks(): Promise<void> {
	await Promise.resolve();
	await Promise.resolve();
}

function pointerEvent(target: Element, type: "pointerdown" | "pointermove", clientY: number): void {
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			button: 0,
			buttons: 1,
			clientX: 0,
			clientY,
			isPrimary: true,
			pointerId: 1,
			pointerType: "mouse",
		}),
	);
}

describe("Drawer.Provider", () => {
	it("stays active until every open drawer is closed or removed", async () => {
		const [firstOpen, setFirstOpen] = createSignal(false);
		const [secondOpen, setSecondOpen] = createSignal(false);
		const [showSecond, setShowSecond] = createSignal(true);
		dispose = render(
			() => (
				<Drawer.Provider>
					<Drawer.IndentBackground data-testid="background" />
					<Drawer.Root open={firstOpen()}>First drawer</Drawer.Root>
					<Show when={showSecond()}>
						<Drawer.Root open={secondOpen()}>Second drawer</Drawer.Root>
					</Show>
				</Drawer.Provider>
			),
			container,
		);

		const background = container.querySelector<HTMLElement>("[data-testid=background]");
		expect(background?.getAttribute("data-inactive")).toBe("");
		expect(background?.hasAttribute("data-active")).toBe(false);

		setFirstOpen(true);
		await flushMicrotasks();
		expect(background?.getAttribute("data-active")).toBe("");

		setFirstOpen(false);
		setSecondOpen(true);
		await flushMicrotasks();
		expect(background?.getAttribute("data-active")).toBe("");

		setShowSecond(false);
		await flushMicrotasks();
		expect(background?.getAttribute("data-inactive")).toBe("");
		expect(background?.hasAttribute("data-active")).toBe(false);
	});

	it("renders indent parts as inactive without a provider", () => {
		dispose = render(
			() => (
				<>
					<Drawer.Indent data-testid="indent" />
					<Drawer.IndentBackground data-testid="background" />
				</>
			),
			container,
		);

		const indent = container.querySelector<HTMLElement>("[data-testid=indent]");
		const background = container.querySelector<HTMLElement>("[data-testid=background]");
		expect(indent?.getAttribute("data-inactive")).toBe("");
		expect(background?.getAttribute("data-inactive")).toBe("");
		expect(indent?.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
		expect(indent?.style.getPropertyValue("--drawer-height")).toBe("");
	});

	it("publishes and clears swipe progress and popup height on Drawer.Indent", async () => {
		const [showDrawer, setShowDrawer] = createSignal(true);
		const [open, setOpen] = createSignal(true);
		const pendingTransition = {
			finished: new Promise<Animation>(() => {}),
			playState: "running",
			transitionProperty: "height",
		} as unknown as Animation;
		dispose = render(
			() => (
				<Drawer.Provider>
					<Drawer.Indent data-testid="indent" style={{ color: "red" }} />
					<Show when={showDrawer()}>
						<Drawer.Root open={open()}>
							<Drawer.Portal>
								<Drawer.Backdrop data-testid="backdrop" />
								<Drawer.Viewport data-testid="viewport">
									<Drawer.Popup
										data-testid="popup"
										ref={(element) => {
											Object.defineProperty(element, "offsetHeight", {
												configurable: true,
												value: 100,
											});
											element.getAnimations = () => [pendingTransition];
										}}
									>
										Drawer
									</Drawer.Popup>
								</Drawer.Viewport>
							</Drawer.Portal>
						</Drawer.Root>
					</Show>
				</Drawer.Provider>
			),
			container,
		);

		const viewport = document.querySelector<HTMLElement>("[data-testid=viewport]");
		const popup = document.querySelector<HTMLElement>("[data-testid=popup]");
		const backdrop = document.querySelector<HTMLElement>("[data-testid=backdrop]");
		const indent = container.querySelector<HTMLElement>("[data-testid=indent]");
		if (!viewport || !popup || !backdrop || !indent) {
			throw new Error("Drawer indentation test parts did not render");
		}

		await flushMicrotasks();
		expect(popup.style.getPropertyValue("--drawer-height")).toBe("");
		const originalElementFromPoint = document.elementFromPoint.bind(document);
		document.elementFromPoint = () => popup;

		try {
			pointerEvent(viewport, "pointerdown", 0);
			pointerEvent(viewport, "pointermove", 1);
			pointerEvent(viewport, "pointermove", 40);
			await flushMicrotasks();

			expect(
				Number.parseFloat(indent.style.getPropertyValue("--drawer-swipe-progress")),
			).toBeCloseTo(0.39);
			expect(indent.style.getPropertyValue("--drawer-height")).toBe("100px");
			expect(backdrop.style.getPropertyValue("--drawer-height")).toBe("100px");
			expect(indent.style.color).toBe("red");

			pointerEvent(viewport, "pointermove", 0);
			await flushMicrotasks();
			expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
			expect(indent.style.getPropertyValue("--drawer-height")).toBe("");
			expect(backdrop.style.getPropertyValue("--drawer-height")).toBe("");

			pointerEvent(viewport, "pointermove", 40);
			await flushMicrotasks();
			expect(indent.style.getPropertyValue("--drawer-height")).toBe("100px");

			setOpen(false);
			await flushMicrotasks();
			expect(popup.style.getPropertyValue("--drawer-height")).toBe("100px");

			setShowDrawer(false);
			await flushMicrotasks();
			expect(indent.style.getPropertyValue("--drawer-swipe-progress")).toBe("0");
			expect(indent.style.getPropertyValue("--drawer-height")).toBe("");
		} finally {
			document.elementFromPoint = originalElementFromPoint;
		}
	});
});
