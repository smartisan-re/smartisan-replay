import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AlphabetIndex } from "./index.ts";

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

function indexBar() {
	const element = container.querySelector("nav");
	if (!element) throw new Error("AlphabetIndex did not render");
	return element;
}

function preparePointerSelection() {
	const bar = indexBar();
	bar.setPointerCapture = vi.fn();
	bar.releasePointerCapture = vi.fn();
	vi.spyOn(bar, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 100, 20, 300));
	return bar;
}

function pointer(type: string, clientY: number, pointerId = 1, button = 0) {
	return new PointerEvent(type, { bubbles: true, cancelable: true, clientY, pointerId, button });
}

describe("AlphabetIndex", () => {
	it("maps pointer coordinates against measured index bounds", () => {
		const onLetterSelected = vi.fn();
		dispose = render(
			() => <AlphabetIndex letters={["A", "B", "C"]} onLetterSelected={onLetterSelected} />,
			container,
		);
		const bar = preparePointerSelection();
		bar.dispatchEvent(pointer("pointerdown", 0));
		bar.dispatchEvent(pointer("pointermove", 250));
		bar.dispatchEvent(pointer("pointermove", 500));
		expect(onLetterSelected.mock.calls).toEqual([["A"], ["B"], ["C"]]);
		bar.dispatchEvent(pointer("pointerup", 500));
	});

	it("stops selection after losing pointer capture", () => {
		const onLetterSelected = vi.fn();
		dispose = render(
			() => <AlphabetIndex letters={["A", "B", "C"]} onLetterSelected={onLetterSelected} />,
			container,
		);
		const bar = preparePointerSelection();
		bar.dispatchEvent(pointer("pointerdown", 0));
		expect(onLetterSelected).toHaveBeenCalledExactlyOnceWith("A");
		bar.dispatchEvent(pointer("lostpointercapture", 0));
		expect(bar.hasAttribute("data-dragging")).toBe(false);
		bar.dispatchEvent(pointer("pointermove", 350));
		expect(onLetterSelected).toHaveBeenCalledTimes(1);
	});
});
