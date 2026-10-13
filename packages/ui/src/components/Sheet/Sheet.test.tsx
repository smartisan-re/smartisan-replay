import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sheet } from "./index.ts";

let container: HTMLDivElement;
let dispose: (() => void) | undefined;
let observers: MockResizeObserver[];

class MockResizeObserver {
	callback: ResizeObserverCallback;
	targets = new Set<Element>();
	constructor(callback: ResizeObserverCallback) {
		this.callback = callback;
		observers.push(this);
	}
	observe(target: Element) {
		this.targets.add(target);
	}
	unobserve(target: Element) {
		this.targets.delete(target);
	}
	disconnect() {
		this.targets.clear();
	}
	resize(target: Element, width: number) {
		if (!this.targets.has(target)) return;
		this.callback(
			[{ target, contentRect: { width } } as ResizeObserverEntry],
			this as unknown as ResizeObserver,
		);
	}
}

function resize(target: Element, width: number) {
	for (const observer of [...observers]) observer.resize(target, width);
}

function popup() {
	const element = document.querySelector<HTMLElement>("[role=dialog]");
	if (!element) throw new Error("Sheet popup did not render");
	return element;
}

beforeEach(() => {
	observers = [];
	vi.stubGlobal("ResizeObserver", MockResizeObserver);
	container = document.createElement("div");
	container.style.containerType = "inline-size";
	document.body.append(container);
});

afterEach(() => {
	dispose?.();
	dispose = undefined;
	container.remove();
	vi.unstubAllGlobals();
});

describe("responsive Sheet", () => {
	it("uses the closest query container and switches at exactly 480 CSS pixels", () => {
		const outer = document.createElement("div");
		outer.style.containerType = "size";
		document.body.append(outer);
		outer.append(container);
		dispose = render(
			() => (
				<Sheet.Root defaultOpen>
					<Sheet.Content data-testid="content">Cities</Sheet.Content>
				</Sheet.Root>
			),
			container,
		);
		resize(outer, 1200);
		resize(container, 479.99);
		expect(popup().getAttribute("data-swipe-direction")).toBe("down");
		expect(popup().querySelector("[data-drawer-content]")).not.toBeNull();
		resize(container, 480);
		expect(popup().hasAttribute("data-swipe-direction")).toBe(false);
		expect(popup().querySelector("[data-testid=content]")?.tagName).toBe("DIV");
		expect(popup().querySelector("[data-drawer-content]")).toBeNull();
		resize(container, 479);
		expect(popup().getAttribute("data-swipe-direction")).toBe("down");
		dispose?.();
		dispose = undefined;
		expect(observers.every((observer) => observer.targets.size === 0)).toBe(true);
		outer.remove();
	});

	it("does not substitute browser width when no query container exists", () => {
		container.style.containerType = "normal";
		dispose = render(() => <Sheet.Root defaultOpen>Body</Sheet.Root>, container);
		expect(popup().getAttribute("data-swipe-direction")).toBe("down");
		expect(observers.some((observer) => observer.targets.has(container))).toBe(false);
	});
});
