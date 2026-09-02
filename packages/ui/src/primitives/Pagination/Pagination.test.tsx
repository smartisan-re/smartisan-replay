import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Pagination } from "./index.ts";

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

function pointerEvent(type: string, init: PointerEventInit = {}): PointerEvent {
	return new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		pointerId: 1,
		pointerType: "mouse",
		isPrimary: true,
		...init,
	});
}

function installPointerCapture(element: Element) {
	element.setPointerCapture = vi.fn();
	element.hasPointerCapture = vi.fn(() => true);
	element.releasePointerCapture = vi.fn();
}

describe("Pagination", () => {
	it("selects exact Item values and exposes single-tab-stop radio semantics", () => {
		const [value, setValue] = createSignal("first");
		const onValueChange = vi.fn(setValue);

		dispose = render(
			() => (
				<Pagination.Root value={value()} onValueChange={onValueChange}>
					<Pagination.List aria-label="Pages" stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item value="first">First</Pagination.Item>
						<Pagination.Item value="second">Second</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const list = container.querySelector<HTMLElement>("[aria-label=Pages]");
		const [first, second] = Array.from(container.querySelectorAll("button"));
		expect(list?.getAttribute("role")).toBe("radiogroup");
		expect(first?.getAttribute("role")).toBe("radio");
		expect(first?.getAttribute("aria-checked")).toBe("true");
		expect(first?.tabIndex).toBe(0);
		expect(first?.hasAttribute("data-current")).toBe(true);
		expect(second?.getAttribute("aria-checked")).toBe("false");
		expect(second?.tabIndex).toBe(-1);

		second?.click();

		expect(onValueChange).toHaveBeenCalledOnce();
		expect(onValueChange).toHaveBeenCalledWith("second");
		expect(first?.getAttribute("aria-checked")).toBe("false");
		expect(first?.tabIndex).toBe(-1);
		expect(second?.getAttribute("aria-checked")).toBe("true");
		expect(second?.tabIndex).toBe(0);
	});

	it("keeps radio roles, checked state, and roving tabindex under runtime prop overrides", () => {
		const unsafeListProps = { role: "group" };
		const unsafeCurrentItemProps = { role: "button", tabIndex: -1, "aria-checked": false };
		const unsafeOtherItemProps = { tabIndex: 0 };
		dispose = render(
			() => (
				<Pagination.Root value="first">
					<Pagination.List {...unsafeListProps} stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item {...unsafeCurrentItemProps} value="first">
							First
						</Pagination.Item>
						<Pagination.Item {...unsafeOtherItemProps} value="second">
							Second
						</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const list = container.firstElementChild;
		const [first, second] = Array.from(container.querySelectorAll("button"));
		expect(list?.getAttribute("role")).toBe("radiogroup");
		expect(first?.getAttribute("role")).toBe("radio");
		expect(first?.getAttribute("aria-checked")).toBe("true");
		expect(first?.tabIndex).toBe(0);
		expect(second?.tabIndex).toBe(-1);
	});

	it("uses DOM order for arrow navigation and wraps at either end", () => {
		const [value, setValue] = createSignal("second");
		const onValueChange = vi.fn(setValue);
		dispose = render(
			() => (
				<Pagination.Root value={value()} onValueChange={onValueChange}>
					<Pagination.List stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item value="first">First</Pagination.Item>
						<span>
							<Pagination.Item value="second">Second</Pagination.Item>
						</span>
						<Pagination.Item value="third">Third</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const [first, second, third] = Array.from(container.querySelectorAll("button"));
		second?.focus();
		second?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowLeft" }));
		expect(onValueChange).toHaveBeenLastCalledWith("first");
		expect(document.activeElement).toBe(first);

		first?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowUp" }));
		expect(onValueChange).toHaveBeenLastCalledWith("third");
		expect(document.activeElement).toBe(third);

		third?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" }));
		expect(onValueChange).toHaveBeenLastCalledWith("first");
		expect(document.activeElement).toBe(first);
	});

	it("requests keyboard selection before moving focus", () => {
		let first: HTMLButtonElement | undefined;
		const onValueChange = vi.fn(() => {
			expect(document.activeElement).toBe(first);
		});
		dispose = render(
			() => (
				<Pagination.Root value="first" onValueChange={onValueChange}>
					<Pagination.List stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item value="first">First</Pagination.Item>
						<Pagination.Item value="second">Second</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		[first] = Array.from(container.querySelectorAll("button"));
		const second = container.querySelectorAll("button")[1];
		first?.focus();
		first?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" }));
		expect(onValueChange).toHaveBeenCalledWith("second");
		expect(document.activeElement).toBe(second);
	});

	it("supports Home and End and skips disabled Items", () => {
		const [value, setValue] = createSignal("first");
		const onValueChange = vi.fn(setValue);
		dispose = render(
			() => (
				<Pagination.Root value={value()} onValueChange={onValueChange}>
					<Pagination.List stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item value="first">First</Pagination.Item>
						<Pagination.Item value="second" disabled>
							Second
						</Pagination.Item>
						<Pagination.Item value="third">Third</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const [first, , third] = Array.from(container.querySelectorAll("button"));
		first?.focus();
		first?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "End" }));
		expect(onValueChange).toHaveBeenLastCalledWith("third");
		expect(document.activeElement).toBe(third);

		third?.dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "Home" }));
		expect(onValueChange).toHaveBeenLastCalledWith("first");
		expect(document.activeElement).toBe(first);
	});

	it("lets a prevented List key handler cancel keyboard navigation", () => {
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root value="first" onValueChange={onValueChange}>
					<Pagination.List
						stepDistance={20}
						gestureAxis="horizontal"
						onKeyDown={(event) => event.preventDefault()}
					>
						<Pagination.Item value="first">First</Pagination.Item>
						<Pagination.Item value="second">Second</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const [first] = Array.from(container.querySelectorAll("button"));
		first?.focus();
		first?.dispatchEvent(
			new KeyboardEvent("keydown", { bubbles: true, cancelable: true, key: "ArrowRight" }),
		);
		expect(onValueChange).not.toHaveBeenCalled();
		expect(document.activeElement).toBe(first);
	});

	it("falls back to the first enabled Item when no value is current", () => {
		dispose = render(
			() => (
				<Pagination.Root>
					<Pagination.List stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item value="first" disabled>
							First
						</Pagination.Item>
						<Pagination.Item value="second">Second</Pagination.Item>
						<Pagination.Item value="third">Third</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const [, second, third] = Array.from(container.querySelectorAll("button"));
		expect(second?.tabIndex).toBe(0);
		expect(third?.tabIndex).toBe(-1);
	});

	it("moves focus to a new controlled value while focus remains inside the List", () => {
		const [value, setValue] = createSignal("first");
		dispose = render(
			() => (
				<Pagination.Root value={value()}>
					<Pagination.List stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item value="first">First</Pagination.Item>
						<Pagination.Item value="second">Second</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const [first, second] = Array.from(container.querySelectorAll("button"));
		first?.focus();
		setValue("second");
		expect(document.activeElement).toBe(second);
	});

	it("respects disabled state and a prevented Item click", () => {
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root value="first" onValueChange={onValueChange}>
					<Pagination.List stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item value="second" disabled>
							Disabled
						</Pagination.Item>
						<Pagination.Item value="third" onClick={(event) => event.preventDefault()}>
							Prevented
						</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const [disabled, prevented] = Array.from(container.querySelectorAll("button"));
		expect(disabled?.disabled).toBe(true);
		expect(disabled?.getAttribute("aria-disabled")).toBe("true");
		expect(disabled?.hasAttribute("data-disabled")).toBe(true);

		disabled?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
		prevented?.click();
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("starts anywhere in List and keeps stepping beyond its bounds", () => {
		const onPageStep = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root value="first">
					<Pagination.List
						data-testid="list"
						stepDistance={20}
						gestureAxis="horizontal"
						onPageStep={onPageStep}
					>
						<Pagination.Item value="third">Third</Pagination.Item>
						<span>List gap</span>
						<Pagination.Item value="first">First</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const list = container.querySelector<HTMLElement>("[data-testid=list]");
		if (!list) throw new Error("Expected List");
		installPointerCapture(list);

		list.dispatchEvent(
			pointerEvent("pointerdown", { button: 0, buttons: 1, clientX: 100, clientY: 20 }),
		);
		expect(list.hasAttribute("data-dragging")).toBe(true);

		list.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: 85, clientY: 500 }));
		expect(onPageStep).not.toHaveBeenCalled();

		list.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: -5, clientY: 500 }));
		expect(onPageStep).toHaveBeenCalledOnce();
		expect(onPageStep.mock.calls[0]?.[0]).toBe(-5);

		list.dispatchEvent(pointerEvent("pointerup", { button: 0, buttons: 0, clientX: -5 }));
		expect(list.hasAttribute("data-dragging")).toBe(false);
		expect(list.releasePointerCapture).toHaveBeenCalledWith(1);
	});

	it("retains unused distance and requires a full reverse step", () => {
		const onPageStep = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root>
					<Pagination.List
						data-testid="list"
						stepDistance={20}
						gestureAxis="horizontal"
						onPageStep={onPageStep}
					/>
				</Pagination.Root>
			),
			container,
		);

		const list = container.querySelector<HTMLElement>("[data-testid=list]");
		if (!list) throw new Error("Expected List");
		installPointerCapture(list);

		list.dispatchEvent(pointerEvent("pointerdown", { button: 0, buttons: 1, clientX: 100 }));
		list.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: 49 }));
		expect(onPageStep.mock.calls.map(([steps]) => steps)).toEqual([-2]);

		list.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: 75 }));
		expect(onPageStep).toHaveBeenCalledOnce();

		list.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: 82 }));
		expect(onPageStep.mock.calls.map(([steps]) => steps)).toEqual([-2, 1]);
	});

	it.each([
		{ direction: "left", gestureAxis: "horizontal" as const, clientX: 79, clientY: 100, steps: -1 },
		{
			direction: "right",
			gestureAxis: "horizontal" as const,
			clientX: 121,
			clientY: 100,
			steps: 1,
		},
		{ direction: "up", gestureAxis: "vertical" as const, clientX: 100, clientY: 79, steps: -1 },
		{ direction: "down", gestureAxis: "vertical" as const, clientX: 100, clientY: 121, steps: 1 },
	])("projects $direction movement onto the signed page axis", (movement) => {
		const onPageStep = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root>
					<Pagination.List
						data-testid="list"
						stepDistance={20}
						gestureAxis={movement.gestureAxis}
						onPageStep={onPageStep}
					/>
				</Pagination.Root>
			),
			container,
		);

		const list = container.querySelector<HTMLElement>("[data-testid=list]");
		if (!list) throw new Error("Expected List");
		installPointerCapture(list);
		list.dispatchEvent(
			pointerEvent("pointerdown", { button: 0, buttons: 1, clientX: 100, clientY: 100 }),
		);
		list.dispatchEvent(
			pointerEvent("pointermove", {
				buttons: 1,
				clientX: movement.clientX,
				clientY: movement.clientY,
			}),
		);

		expect(onPageStep.mock.calls[0]?.[0]).toBe(movement.steps);
	});

	it("ignores other pointers and ends on cancellation", () => {
		const onPageStep = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root>
					<Pagination.List
						data-testid="list"
						stepDistance={20}
						gestureAxis="horizontal"
						onPageStep={onPageStep}
					/>
				</Pagination.Root>
			),
			container,
		);

		const list = container.querySelector<HTMLElement>("[data-testid=list]");
		if (!list) throw new Error("Expected List");
		installPointerCapture(list);
		list.dispatchEvent(pointerEvent("pointerdown", { button: 0, buttons: 1, clientX: 0 }));
		list.dispatchEvent(pointerEvent("pointermove", { pointerId: 2, buttons: 1, clientX: 50 }));
		expect(onPageStep).not.toHaveBeenCalled();

		list.dispatchEvent(pointerEvent("pointercancel", { pointerId: 1, buttons: 0 }));
		list.dispatchEvent(pointerEvent("pointermove", { pointerId: 1, buttons: 1, clientX: 50 }));
		expect(onPageStep).not.toHaveBeenCalled();
		expect(list.hasAttribute("data-dragging")).toBe(false);
	});

	it("does not start when pointer capture fails", () => {
		const onPageStep = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root>
					<Pagination.List
						data-testid="list"
						stepDistance={20}
						gestureAxis="horizontal"
						onPageStep={onPageStep}
					/>
				</Pagination.Root>
			),
			container,
		);

		const list = container.querySelector<HTMLElement>("[data-testid=list]");
		if (!list) throw new Error("Expected List");
		list.setPointerCapture = vi.fn(() => {
			throw new DOMException("Pointer is not active", "NotFoundError");
		});
		list.dispatchEvent(pointerEvent("pointerdown", { button: 0, buttons: 1, clientX: 0 }));
		list.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: 30 }));
		expect(list.hasAttribute("data-dragging")).toBe(false);
		expect(onPageStep).not.toHaveBeenCalled();
	});

	it("ends when a disconnected capture target reports lost pointer capture on document", () => {
		dispose = render(
			() => (
				<Pagination.Root value="first">
					<Pagination.List data-testid="list" stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item value="first">First</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const list = container.querySelector<HTMLElement>("[data-testid=list]");
		const item = container.querySelector<HTMLButtonElement>("button");
		if (!list || !item) throw new Error("Expected List and Item");
		installPointerCapture(item);
		item.dispatchEvent(pointerEvent("pointerdown", { button: 0, buttons: 1 }));
		item.remove();
		document.dispatchEvent(pointerEvent("lostpointercapture", { pointerId: 1 }));
		expect(list.hasAttribute("data-dragging")).toBe(false);
	});

	it("cancels an active gesture when Root becomes disabled", () => {
		const [disabled, setDisabled] = createSignal(false);
		const onPageStep = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root disabled={disabled()}>
					<Pagination.List
						data-testid="list"
						stepDistance={20}
						gestureAxis="horizontal"
						onPageStep={onPageStep}
					/>
				</Pagination.Root>
			),
			container,
		);

		const list = container.querySelector<HTMLElement>("[data-testid=list]");
		if (!list) throw new Error("Expected List");
		installPointerCapture(list);
		list.dispatchEvent(pointerEvent("pointerdown", { button: 0, buttons: 1, clientX: 0 }));
		setDisabled(true);
		list.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: 30 }));
		expect(list.hasAttribute("data-dragging")).toBe(false);
		expect(onPageStep).not.toHaveBeenCalled();
	});

	it("suppresses exact Item selection after a page-step gesture", () => {
		const onValueChange = vi.fn();
		const onPageStep = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root value="first" onValueChange={onValueChange}>
					<Pagination.List stepDistance={20} gestureAxis="horizontal" onPageStep={onPageStep}>
						<Pagination.Item value="second">Second</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const item = container.querySelector<HTMLButtonElement>("button");
		if (!item) throw new Error("Expected Item");
		installPointerCapture(item);
		item.dispatchEvent(pointerEvent("pointerdown", { button: 0, buttons: 1, clientX: 100 }));
		item.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: 75 }));
		item.dispatchEvent(pointerEvent("pointerup", { button: 0, buttons: 0, clientX: 75 }));
		item.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));

		expect(onPageStep).toHaveBeenCalledOnce();
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("preserves an Item click when movement never crosses a step boundary", () => {
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root value="first" onValueChange={onValueChange}>
					<Pagination.List stepDistance={20} gestureAxis="horizontal">
						<Pagination.Item value="second">Second</Pagination.Item>
					</Pagination.List>
				</Pagination.Root>
			),
			container,
		);

		const item = container.querySelector<HTMLButtonElement>("button");
		if (!item) throw new Error("Expected Item");
		installPointerCapture(item);
		item.dispatchEvent(pointerEvent("pointerdown", { button: 0, buttons: 1, clientX: 100 }));
		item.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: 85 }));
		item.dispatchEvent(pointerEvent("pointerup", { button: 0, buttons: 0, clientX: 85 }));
		item.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));

		expect(onValueChange).toHaveBeenCalledWith("second");
	});

	it("lets prevented pointer handlers cancel gesture work", () => {
		const onPageStep = vi.fn();
		dispose = render(
			() => (
				<Pagination.Root>
					<Pagination.List
						data-testid="list"
						stepDistance={20}
						gestureAxis="horizontal"
						onPageStep={onPageStep}
						onPointerDown={(event) => event.preventDefault()}
					/>
				</Pagination.Root>
			),
			container,
		);

		const list = container.querySelector<HTMLElement>("[data-testid=list]");
		if (!list) throw new Error("Expected List");
		installPointerCapture(list);
		list.dispatchEvent(pointerEvent("pointerdown", { button: 0, buttons: 1, clientX: 0 }));
		list.dispatchEvent(pointerEvent("pointermove", { buttons: 1, clientX: 50 }));

		expect(list.setPointerCapture).not.toHaveBeenCalled();
		expect(onPageStep).not.toHaveBeenCalled();
	});

	it("adds only axis-specific touch behavior and lets caller styles override it", () => {
		dispose = render(
			() => (
				<Pagination.Root>
					<Pagination.List data-testid="horizontal" stepDistance={20} gestureAxis="horizontal" />
					<Pagination.List
						data-testid="vertical"
						stepDistance={20}
						gestureAxis="vertical"
						style={{ "touch-action": "none" }}
					/>
				</Pagination.Root>
			),
			container,
		);

		expect(
			container.querySelector<HTMLElement>("[data-testid=horizontal]")?.style.touchAction,
		).toBe("pan-y pinch-zoom");
		expect(container.querySelector<HTMLElement>("[data-testid=vertical]")?.style.touchAction).toBe(
			"none",
		);
	});
});
