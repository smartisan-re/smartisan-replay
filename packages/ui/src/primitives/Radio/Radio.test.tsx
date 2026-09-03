import { createSignal, type JSX } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RadioGroup } from "../RadioGroup/index.ts";
import { Radio } from "./index.ts";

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

function getRadios(): HTMLElement[] {
	return Array.from(container.querySelectorAll<HTMLElement>('[role="radio"]'));
}

function getInputs(): HTMLInputElement[] {
	return Array.from(container.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
}

function key(target: EventTarget, type: "keydown" | "keyup", value: string, init = {}) {
	target.dispatchEvent(
		new KeyboardEvent(type, {
			bubbles: true,
			cancelable: true,
			key: value,
			...init,
		}),
	);
}

async function flushMicrotasks(): Promise<void> {
	await Promise.resolve();
	await Promise.resolve();
}

describe("Radio", () => {
	it("renders Base UI's radio structure, state attributes, and native form value", () => {
		const form = document.createElement("form");
		const selectedValue = { id: 2 };
		document.body.append(form);
		container.remove();
		form.append(container);

		dispose = render(
			() => (
				<RadioGroup name="choice" defaultValue={selectedValue} required>
					<Radio.Root value={{ id: 1 }}>One</Radio.Root>
					<Radio.Root value={selectedValue}>
						Two
						<Radio.Indicator data-testid="indicator" />
					</Radio.Root>
				</RadioGroup>
			),
			container,
		);

		const group = container.firstElementChild as HTMLElement;
		const radios = getRadios();
		const inputs = getInputs();

		expect(group.getAttribute("role")).toBe("radiogroup");
		expect(group.getAttribute("aria-required")).toBe("true");
		expect(group.hasAttribute("data-required")).toBe(true);
		expect(radios).toHaveLength(2);
		expect(inputs).toHaveLength(2);
		expect(radios[0]?.nextElementSibling).toBe(inputs[0]);
		expect(radios[1]?.nextElementSibling).toBe(inputs[1]);
		expect(radios[0]?.hasAttribute("value")).toBe(false);
		expect(radios[0]?.hasAttribute("data-unchecked")).toBe(true);
		expect(radios[1]?.hasAttribute("data-checked")).toBe(true);
		expect(radios[1]?.hasAttribute("data-required")).toBe(true);
		expect(radios[1]?.hasAttribute("aria-required")).toBe(false);
		expect(inputs[1]?.checked).toBe(true);
		expect(inputs[1]?.required).toBe(true);
		expect(new FormData(form).get("choice")).toBe('{"id":2}');
		expect(container.querySelector('[data-testid="indicator"]')).not.toBeNull();

		form.remove();
	});

	it("changes on click, reports Base UI event details, and emits one ancestor click", () => {
		const onValueChange = vi.fn();
		const onParentClick = vi.fn();
		dispose = render(
			() => (
				<div onClick={onParentClick}>
					<RadioGroup onValueChange={onValueChange}>
						<Radio.Root value="a">A</Radio.Root>
					</RadioGroup>
				</div>
			),
			container,
		);

		const radio = getRadios()[0]!;
		radio.click();

		expect(radio.getAttribute("aria-checked")).toBe("true");
		expect(getInputs()[0]?.checked).toBe(true);
		expect(onParentClick).toHaveBeenCalledTimes(1);
		expect(onValueChange).toHaveBeenCalledTimes(1);
		const [value, details] = onValueChange.mock.calls[0]!;
		expect(value).toBe("a");
		expect(details.reason).toBe("none");
		expect(details.event.type).toBe("click");
		expect(details.trigger).toBeUndefined();
		expect(details.isCanceled).toBe(false);
		details.allowPropagation();
		expect(details.isPropagationAllowed).toBe(true);
	});

	it("moves focus and the roving tab stop to the clicked radio", async () => {
		dispose = render(
			() => (
				<RadioGroup defaultValue="a">
					<Radio.Root value="a">A</Radio.Root>
					<Radio.Root value="b">B</Radio.Root>
				</RadioGroup>
			),
			container,
		);
		await flushMicrotasks();

		const radios = getRadios();
		radios[1]!.click();

		expect(document.activeElement).toBe(radios[1]);
		expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, 0]);
	});

	it("preserves keyboard modifiers in the change event details", () => {
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<RadioGroup onValueChange={onValueChange}>
					<Radio.Root value="a">A</Radio.Root>
				</RadioGroup>
			),
			container,
		);

		getRadios()[0]!.dispatchEvent(
			new MouseEvent("click", {
				bubbles: true,
				cancelable: true,
				shiftKey: true,
			}),
		);

		expect(onValueChange.mock.calls[0]?.[1].event.shiftKey).toBe(true);
	});

	it("keeps state unchanged when onValueChange is canceled", () => {
		dispose = render(
			() => (
				<RadioGroup onValueChange={(_, details) => details.cancel()}>
					<Radio.Root value="a">A</Radio.Root>
				</RadioGroup>
			),
			container,
		);

		const radio = getRadios()[0]!;
		radio.click();

		expect(radio.getAttribute("aria-checked")).toBe("false");
		expect(getInputs()[0]?.checked).toBe(false);
	});

	it("reports a controlled change without changing the controlled state", () => {
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<RadioGroup value="a" onValueChange={onValueChange}>
					<Radio.Root value="a">A</Radio.Root>
					<Radio.Root value="b">B</Radio.Root>
				</RadioGroup>
			),
			container,
		);

		getRadios()[1]!.click();

		expect(onValueChange).toHaveBeenCalledTimes(1);
		expect(onValueChange.mock.calls[0]?.[0]).toBe("b");
		expect(getRadios()[0]?.getAttribute("aria-checked")).toBe("true");
		expect(getRadios()[1]?.getAttribute("aria-checked")).toBe("false");
		expect(getInputs()[0]?.checked).toBe(true);
		expect(getInputs()[1]?.checked).toBe(false);
	});

	it("selects with Space on keyup but not with Enter", () => {
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<RadioGroup onValueChange={onValueChange}>
					<Radio.Root value="a">A</Radio.Root>
				</RadioGroup>
			),
			container,
		);

		const radio = getRadios()[0]!;
		radio.focus();
		key(radio, "keydown", " ");
		expect(onValueChange).not.toHaveBeenCalled();
		key(radio, "keyup", " ");
		expect(onValueChange).toHaveBeenCalledTimes(1);

		onValueChange.mockClear();
		key(radio, "keydown", "Enter");
		key(radio, "keyup", "Enter");
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("uses the selected item as the tab stop and selects while navigating", async () => {
		const onValueChange = vi.fn();
		dispose = render(
			() => (
				<RadioGroup defaultValue="b" onValueChange={onValueChange}>
					<Radio.Root value="a">A</Radio.Root>
					<Radio.Root value="b">B</Radio.Root>
					<Radio.Root value="disabled" disabled>
						Disabled
					</Radio.Root>
					<Radio.Root value="c">C</Radio.Root>
				</RadioGroup>
			),
			container,
		);
		await flushMicrotasks();

		const radios = getRadios();
		expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, 0, -1, -1]);

		radios[1]!.focus();
		key(radios[1]!, "keydown", "ArrowRight");
		await flushMicrotasks();

		expect(document.activeElement).toBe(radios[3]);
		expect(radios[3]?.getAttribute("aria-checked")).toBe("true");
		expect(onValueChange.mock.calls[0]?.[0]).toBe("c");

		key(radios[3]!, "keydown", "ArrowRight");
		await flushMicrotasks();
		expect(document.activeElement).toBe(radios[0]);
		expect(radios[0]?.getAttribute("aria-checked")).toBe("true");
	});

	it("allows Shift navigation, ignores other modifiers, and disables Home/End", async () => {
		dispose = render(
			() => (
				<RadioGroup defaultValue="a">
					<Radio.Root value="a">A</Radio.Root>
					<Radio.Root value="b">B</Radio.Root>
				</RadioGroup>
			),
			container,
		);
		await flushMicrotasks();

		const [a, b] = getRadios();
		a!.focus();
		key(a!, "keydown", "ArrowRight", { ctrlKey: true });
		await flushMicrotasks();
		expect(document.activeElement).toBe(a);

		key(a!, "keydown", "End");
		await flushMicrotasks();
		expect(document.activeElement).toBe(a);

		key(a!, "keydown", "ArrowRight", { shiftKey: true });
		await flushMicrotasks();
		expect(document.activeElement).toBe(b);
		expect(b?.getAttribute("aria-checked")).toBe("true");
	});

	it("reverses horizontal navigation in RTL", async () => {
		dispose = render(
			() => (
				<RadioGroup dir="rtl" defaultValue="b">
					<Radio.Root value="a">A</Radio.Root>
					<Radio.Root value="b">B</Radio.Root>
					<Radio.Root value="c">C</Radio.Root>
				</RadioGroup>
			),
			container,
		);
		await flushMicrotasks();

		const radios = getRadios();
		radios[1]!.focus();
		key(radios[1]!, "keydown", "ArrowRight");
		await flushMicrotasks();
		expect(document.activeElement).toBe(radios[0]);
	});

	it("starts on a checked disabled radio and can navigate to an enabled radio", async () => {
		dispose = render(
			() => (
				<RadioGroup defaultValue="b">
					<Radio.Root value="a">A</Radio.Root>
					<Radio.Root value="b" disabled>
						B
					</Radio.Root>
					<Radio.Root value="c">C</Radio.Root>
				</RadioGroup>
			),
			container,
		);
		await flushMicrotasks();

		const radios = getRadios();
		expect(radios.map((radio) => radio.tabIndex)).toEqual([-1, 0, -1]);
		radios[1]!.focus();
		key(radios[1]!, "keydown", "ArrowRight");
		await flushMicrotasks();
		expect(document.activeElement).toBe(radios[2]);
		expect(radios[2]?.getAttribute("aria-checked")).toBe("true");
	});

	it("moves the tab stop back to the checked radio when the highlighted radio unmounts", async () => {
		const [showLast, setShowLast] = createSignal(true);
		dispose = render(
			() => (
				<RadioGroup value="b">
					<Radio.Root value="a">A</Radio.Root>
					<Radio.Root value="b">B</Radio.Root>
					{showLast() && <Radio.Root value="c">C</Radio.Root>}
				</RadioGroup>
			),
			container,
		);
		await flushMicrotasks();

		const radios = getRadios();
		radios[1]!.focus();
		key(radios[1]!, "keydown", "ArrowDown");
		await flushMicrotasks();
		expect(radios[2]?.tabIndex).toBe(0);

		setShowLast(false);
		await flushMicrotasks();
		expect(getRadios().map((radio) => radio.tabIndex)).toEqual([-1, 0]);
	});

	it("inherits disabled and read-only state from the group", () => {
		const onDisabledChange = vi.fn();
		dispose = render(
			() => (
				<>
					<RadioGroup disabled onValueChange={onDisabledChange}>
						<Radio.Root value="a">Disabled</Radio.Root>
					</RadioGroup>
					<RadioGroup readOnly defaultValue="a">
						<Radio.Root value="a">Read only A</Radio.Root>
						<Radio.Root value="b">Read only B</Radio.Root>
					</RadioGroup>
				</>
			),
			container,
		);

		const radios = getRadios();
		radios[0]!.click();
		radios[2]!.click();
		expect(onDisabledChange).not.toHaveBeenCalled();
		expect(radios[0]?.getAttribute("aria-disabled")).toBe("true");
		expect(radios[0]?.hasAttribute("data-disabled")).toBe(true);
		expect(radios[2]?.hasAttribute("data-readonly")).toBe(true);
		expect(radios[2]?.getAttribute("aria-checked")).toBe("false");
	});

	it("associates the visual radio with a label targeting the hidden input", () => {
		dispose = render(
			() => (
				<>
					<label for="choice-a">Choice A</label>
					<RadioGroup>
						<Radio.Root id="choice-a" value="a" />
					</RadioGroup>
				</>
			),
			container,
		);

		const label = container.querySelector("label")!;
		const radio = getRadios()[0]!;
		const input = getInputs()[0]!;
		expect(input.id).toBe("choice-a");
		expect(radio.id).not.toBe("choice-a");
		expect(label.id).not.toBe("");
		expect(radio.getAttribute("aria-labelledby")).toBe(label.id);

		label.click();
		expect(radio.getAttribute("aria-checked")).toBe("true");
	});

	it("supports a native button root and standalone radio", () => {
		dispose = render(
			() => (
				<>
					<RadioGroup>
						<Radio.Root
							id="native-radio"
							value="a"
							nativeButton
							render={(props) => (
								<button {...(props as JSX.ButtonHTMLAttributes<HTMLButtonElement>)} />
							)}
						>
							Native
						</Radio.Root>
					</RadioGroup>
					<Radio.Root value="">Standalone</Radio.Root>
				</>
			),
			container,
		);

		const radios = getRadios();
		const inputs = getInputs();
		expect(radios[0]?.tagName).toBe("BUTTON");
		expect(radios[0]?.id).toBe("native-radio");
		expect(inputs[0]?.id).toBe("");
		expect(radios[1]?.getAttribute("aria-checked")).toBe("true");
		expect(radios[1]?.tabIndex).toBe(0);
	});

	it("restores the controlled hidden input state for a standalone unchecked radio", () => {
		dispose = render(() => <Radio.Root value="a">Standalone unchecked</Radio.Root>, container);

		const radio = getRadios()[0]!;
		const input = getInputs()[0]!;
		radio.click();
		expect(radio.getAttribute("aria-checked")).toBe("false");
		expect(input.checked).toBe(false);
	});

	it("forwards the group inputRef to the selected input, or the first enabled input", () => {
		const refs: Array<HTMLInputElement | null> = [];
		dispose = render(
			() => (
				<RadioGroup
					defaultValue="b"
					inputRef={(input) => {
						refs.push(input);
					}}
				>
					<Radio.Root value="a">A</Radio.Root>
					<Radio.Root value="b">B</Radio.Root>
				</RadioGroup>
			),
			container,
		);

		expect(refs.at(-1)).toBe(getInputs()[1]);
	});

	it("detaches inputRef when its representative input unmounts", async () => {
		const [showFirst, setShowFirst] = createSignal(true);
		const refs: Array<HTMLInputElement | null> = [];
		dispose = render(
			() => (
				<RadioGroup
					inputRef={(input) => {
						refs.push(input);
					}}
				>
					{showFirst() && <Radio.Root value="a">A</Radio.Root>}
					<Radio.Root value="b">B</Radio.Root>
				</RadioGroup>
			),
			container,
		);
		expect(refs.at(-1)).toBe(getInputs()[0]);

		setShowFirst(false);
		await flushMicrotasks();
		expect(refs.at(-1)).toBeNull();
	});

	it("mounts Indicator only while checked unless keepMounted is set", () => {
		const [value, setValue] = createSignal("a");
		dispose = render(
			() => (
				<RadioGroup value={value()} onValueChange={setValue}>
					<Radio.Root value="a">
						<Radio.Indicator data-testid="conditional" />
						<Radio.Indicator data-testid="persistent" keepMounted />
					</Radio.Root>
					<Radio.Root value="b">B</Radio.Root>
				</RadioGroup>
			),
			container,
		);

		expect(container.querySelector('[data-testid="conditional"]')).not.toBeNull();
		getRadios()[1]!.click();
		expect(container.querySelector('[data-testid="conditional"]')).toBeNull();
		expect(
			container.querySelector('[data-testid="persistent"]')?.hasAttribute("data-unchecked"),
		).toBe(true);
	});
});
