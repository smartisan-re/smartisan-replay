// Behavioral contracts adapted from Base UI v1.7.0 Drawer viewport tests.
// See LICENSE.base-ui.txt in this directory.
import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Drawer } from "./index.ts";

type Point = { clientX: number; clientY: number };
type SwipeDirection = "up" | "down" | "left" | "right";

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
	window.getSelection()?.removeAllRanges();
	vi.restoreAllMocks();
});

function setEventTimeStamp(event: Event, timeStamp: number): void {
	Object.defineProperty(event, "timeStamp", { configurable: true, value: timeStamp });
}

function dispatchPointer(
	target: Element,
	type: "pointerdown" | "pointermove" | "pointerup" | "pointercancel",
	point: Point,
	options: {
		buttons?: number;
		pointerType?: string;
		timeStamp?: number;
	} = {},
): PointerEvent {
	const event = new PointerEvent(type, {
		bubbles: true,
		cancelable: true,
		button: 0,
		buttons: options.buttons ?? (type === "pointerup" || type === "pointercancel" ? 0 : 1),
		clientX: point.clientX,
		clientY: point.clientY,
		isPrimary: true,
		pointerId: 1,
		pointerType: options.pointerType ?? "mouse",
	});
	if (options.timeStamp !== undefined) setEventTimeStamp(event, options.timeStamp);
	target.dispatchEvent(event);
	return event;
}

function createTouch(target: EventTarget, point: Point): Touch | (Point & { target: EventTarget }) {
	if (typeof Touch === "function") {
		return new Touch({ identifier: 1, target, ...point });
	}
	return { ...point, target };
}

function dispatchTouch(
	target: Element,
	type: "touchstart" | "touchmove" | "touchend" | "touchcancel",
	point: Point,
	options: { cancelable?: boolean; touches?: number } = {},
): Event {
	const event = new Event(type, {
		bubbles: true,
		cancelable: options.cancelable ?? true,
		composed: true,
	});
	const activeTouches = options.touches ?? (type === "touchend" || type === "touchcancel" ? 0 : 1);
	const touch = createTouch(target, point);
	Object.defineProperties(event, {
		touches: { configurable: true, value: activeTouches === 0 ? [] : [touch] },
		changedTouches: { configurable: true, value: [touch] },
	});
	target.dispatchEvent(event);
	return event;
}

function movementFor(
	direction: SwipeDirection,
	distance: number,
): {
	start: Point;
	warmup: Point;
	end: Point;
} {
	switch (direction) {
		case "up":
			return {
				start: { clientX: 0, clientY: 200 },
				warmup: { clientX: 0, clientY: 199 },
				end: { clientX: 0, clientY: 199 - distance },
			};
		case "left":
			return {
				start: { clientX: 200, clientY: 0 },
				warmup: { clientX: 199, clientY: 0 },
				end: { clientX: 199 - distance, clientY: 0 },
			};
		case "right":
			return {
				start: { clientX: 0, clientY: 0 },
				warmup: { clientX: 1, clientY: 0 },
				end: { clientX: 1 + distance, clientY: 0 },
			};
		default:
			return {
				start: { clientX: 0, clientY: 0 },
				warmup: { clientX: 0, clientY: 1 },
				end: { clientX: 0, clientY: 1 + distance },
			};
	}
}

function setPopupSize(popup: HTMLElement, size = 200): void {
	Object.defineProperties(popup, {
		offsetHeight: { configurable: true, value: size },
		offsetWidth: { configurable: true, value: size },
	});
}

function mockElementFromPoint(element: Element): () => void {
	return mockElementFromPointGetter(() => element);
}

function mockElementFromPointGetter(getElement: () => Element): () => void {
	const original = document.elementFromPoint.bind(document);
	Object.defineProperty(document, "elementFromPoint", {
		configurable: true,
		value: getElement,
	});
	return () => {
		Object.defineProperty(document, "elementFromPoint", {
			configurable: true,
			value: original,
		});
	};
}

function mountSwipeCase(
	options: {
		direction?: SwipeDirection;
		keepMounted?: boolean;
		open?: boolean;
		onOpenChange?: (open: boolean) => void;
		children?: unknown;
	} = {},
): {
	backdrop: HTMLElement;
	popup: HTMLElement;
	viewport: HTMLElement;
} {
	dispose = render(
		() => (
			<Drawer.Root
				open={options.open}
				defaultOpen={options.open === undefined}
				onOpenChange={options.onOpenChange}
				swipeDirection={options.direction}
			>
				<Drawer.Portal keepMounted={options.keepMounted}>
					<Drawer.Backdrop data-testid="backdrop" />
					<Drawer.Viewport data-testid="viewport">
						<Drawer.Popup data-testid="popup">{options.children as never}</Drawer.Popup>
					</Drawer.Viewport>
				</Drawer.Portal>
			</Drawer.Root>
		),
		container,
	);

	const backdrop = document.querySelector<HTMLElement>("[data-testid=backdrop]");
	const popup = document.querySelector<HTMLElement>("[data-testid=popup]");
	const viewport = document.querySelector<HTMLElement>("[data-testid=viewport]");
	if (!backdrop || !popup || !viewport) throw new Error("Drawer swipe fixture did not render");
	setPopupSize(popup);
	return { backdrop, popup, viewport };
}

function pointerSwipe(
	viewport: HTMLElement,
	direction: SwipeDirection,
	distance: number,
	times = { start: 1000, warmup: 1100, end: 1600 },
): void {
	const points = movementFor(direction, distance);
	dispatchPointer(viewport, "pointerdown", points.start, { timeStamp: times.start });
	dispatchPointer(viewport, "pointermove", points.warmup, { timeStamp: times.warmup });
	dispatchPointer(viewport, "pointermove", points.end, { timeStamp: times.end - 10 });
	dispatchPointer(viewport, "pointerup", points.end, { timeStamp: times.end });
}

describe("Drawer.Viewport", () => {
	it.each(["down", "up", "left", "right"] as const)(
		"dismisses a %s drawer after a slow drag beyond half its size",
		(direction) => {
			const onOpenChange = vi.fn();
			const { popup, viewport } = mountSwipeCase({ direction, onOpenChange });
			const restoreElementFromPoint = mockElementFromPoint(popup);

			try {
				pointerSwipe(viewport, direction, 120);
			} finally {
				restoreElementFromPoint();
			}

			expect(onOpenChange).toHaveBeenCalledWith(false);
			expect(document.querySelector("[role=dialog]")).toBeNull();
		},
	);

	it("keeps the drawer open after a slow sub-threshold drag", () => {
		const onOpenChange = vi.fn();
		const { popup, viewport } = mountSwipeCase({ onOpenChange });
		const restoreElementFromPoint = mockElementFromPoint(popup);

		try {
			pointerSwipe(viewport, "down", 80);
		} finally {
			restoreElementFromPoint();
		}

		expect(onOpenChange).not.toHaveBeenCalled();
		expect(document.querySelector("[role=dialog]")).not.toBeNull();
	});

	it("still dismisses after a small reversal when the final displacement exceeds the threshold", () => {
		const onOpenChange = vi.fn();
		const { popup, viewport } = mountSwipeCase({ onOpenChange });
		const restoreElementFromPoint = mockElementFromPoint(popup);

		try {
			dispatchPointer(viewport, "pointerdown", { clientX: 0, clientY: 0 }, { timeStamp: 1000 });
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 1 }, { timeStamp: 1100 });
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 150 }, { timeStamp: 1400 });
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 139 }, { timeStamp: 1500 });
			dispatchPointer(viewport, "pointerup", { clientX: 0, clientY: 139 }, { timeStamp: 1600 });
		} finally {
			restoreElementFromPoint();
		}

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it("dismisses on a fast swipe below the distance threshold", () => {
		const onOpenChange = vi.fn();
		const { popup, viewport } = mountSwipeCase({ onOpenChange });
		const restoreElementFromPoint = mockElementFromPoint(popup);

		try {
			pointerSwipe(viewport, "down", 30, { start: 1000, warmup: 1001, end: 1030 });
		} finally {
			restoreElementFromPoint();
		}

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it("does not dismiss in the opposite direction", () => {
		const onOpenChange = vi.fn();
		const { popup, viewport } = mountSwipeCase({ direction: "down", onOpenChange });
		const restoreElementFromPoint = mockElementFromPoint(popup);
		const points = movementFor("up", 150);

		try {
			dispatchPointer(viewport, "pointerdown", points.start);
			dispatchPointer(viewport, "pointermove", points.warmup);
			dispatchPointer(viewport, "pointermove", points.end);
			dispatchPointer(viewport, "pointerup", points.end);
		} finally {
			restoreElementFromPoint();
		}

		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it.each(["pointer", "touch"] as const)(
		"runs the release decision when a %s gesture is cancelled",
		(input) => {
			const onOpenChange = vi.fn();
			const { popup, viewport } = mountSwipeCase({ onOpenChange });
			const restoreElementFromPoint = mockElementFromPoint(popup);

			try {
				if (input === "pointer") {
					dispatchPointer(viewport, "pointerdown", { clientX: 0, clientY: 0 }, { timeStamp: 1000 });
					dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 1 }, { timeStamp: 1100 });
					dispatchPointer(
						viewport,
						"pointermove",
						{ clientX: 0, clientY: 120 },
						{ timeStamp: 1500 },
					);
					dispatchPointer(
						viewport,
						"pointercancel",
						{ clientX: 0, clientY: 120 },
						{ timeStamp: 1600 },
					);
				} else {
					dispatchTouch(viewport, "touchstart", { clientX: 0, clientY: 0 });
					dispatchTouch(viewport, "touchmove", { clientX: 0, clientY: 1 });
					dispatchTouch(viewport, "touchmove", { clientX: 0, clientY: 120 });
					dispatchTouch(viewport, "touchcancel", { clientX: 0, clientY: 120 });
				}
			} finally {
				restoreElementFromPoint();
			}

			expect(onOpenChange).toHaveBeenCalledWith(false);
		},
	);

	it("toggles swipe state and movement CSS variables on popup and backdrop", () => {
		const { backdrop, popup, viewport } = mountSwipeCase();
		const restoreElementFromPoint = mockElementFromPoint(popup);

		try {
			dispatchPointer(viewport, "pointerdown", { clientX: 0, clientY: 0 }, { timeStamp: 1000 });
			expect(popup.getAttribute("data-swiping")).toBe("");
			expect(backdrop.getAttribute("data-swiping")).toBe("");

			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 1 }, { timeStamp: 1100 });
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 60 }, { timeStamp: 1500 });
			expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).not.toBe("0px");
			expect(backdrop.style.getPropertyValue("--drawer-swipe-progress")).not.toBe("0");

			dispatchPointer(viewport, "pointercancel", { clientX: 0, clientY: 60 }, { timeStamp: 1600 });
			expect(popup.hasAttribute("data-swiping")).toBe(false);
			expect(backdrop.hasAttribute("data-swiping")).toBe(false);
			expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("0px");
		} finally {
			restoreElementFromPoint();
		}
	});

	it("clears text selection on non-touch swipe start", () => {
		const text = document.createTextNode("Selectable drawer text");
		const span = document.createElement("span");
		span.append(text);
		const { popup, viewport } = mountSwipeCase({ children: span });
		const selection = window.getSelection();
		if (!selection) throw new Error("Selection API is unavailable");
		const range = document.createRange();
		range.setStart(text, 0);
		range.setEnd(text, 10);
		selection.addRange(range);
		const restoreElementFromPoint = mockElementFromPoint(popup);

		try {
			dispatchPointer(viewport, "pointerdown", { clientX: 0, clientY: 0 });
		} finally {
			restoreElementFromPoint();
		}

		expect(selection.rangeCount).toBe(0);
	});

	it("does not start non-touch swipes from interactive elements", () => {
		const button = document.createElement("button");
		button.textContent = "Action";
		const { backdrop } = mountSwipeCase({ children: button });
		const restoreElementFromPoint = mockElementFromPoint(button);

		try {
			dispatchPointer(button, "pointerdown", { clientX: 0, clientY: 0 });
		} finally {
			restoreElementFromPoint();
		}

		expect(backdrop.hasAttribute("data-swiping")).toBe(false);
	});

	it.each(["button", "range"] as const)(
		"starts a pending pointer swipe after leaving a %s control",
		(controlType) => {
			const control = document.createElement("input");
			control.type = controlType;
			const { backdrop, popup, viewport } = mountSwipeCase({ children: control });
			let hitTarget: Element = control;
			const restoreElementFromPoint = mockElementFromPointGetter(() => hitTarget);

			try {
				dispatchPointer(control, "pointerdown", { clientX: 0, clientY: 0 });
				hitTarget = popup;
				dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 40 });
				expect(backdrop.getAttribute("data-swiping")).toBe("");
				dispatchPointer(viewport, "pointercancel", { clientX: 0, clientY: 40 });
			} finally {
				restoreElementFromPoint();
			}
		},
	);

	it("does not start a pointer swipe while it remains inside a same-axis scroller", () => {
		const scroller = document.createElement("div");
		scroller.style.overflowY = "auto";
		Object.defineProperties(scroller, {
			clientHeight: { configurable: true, value: 100 },
			scrollHeight: { configurable: true, value: 300 },
		});
		const { backdrop, viewport } = mountSwipeCase({ children: scroller });
		const restoreElementFromPoint = mockElementFromPoint(scroller);

		try {
			dispatchPointer(scroller, "pointerdown", { clientX: 0, clientY: 0 });
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 80 });
			dispatchPointer(viewport, "pointerup", { clientX: 0, clientY: 80 });
		} finally {
			restoreElementFromPoint();
		}

		expect(backdrop.hasAttribute("data-swiping")).toBe(false);
	});

	it("starts a pending pointer swipe after leaving a same-axis scroller", () => {
		const scroller = document.createElement("div");
		scroller.style.overflowY = "auto";
		Object.defineProperties(scroller, {
			clientHeight: { configurable: true, value: 100 },
			scrollHeight: { configurable: true, value: 300 },
		});
		const { backdrop, popup, viewport } = mountSwipeCase({ children: scroller });
		let hitTarget: Element = scroller;
		const restoreElementFromPoint = mockElementFromPointGetter(() => hitTarget);

		try {
			dispatchPointer(scroller, "pointerdown", { clientX: 0, clientY: 0 });
			hitTarget = popup;
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 80 });
			expect(backdrop.getAttribute("data-swiping")).toBe("");
			dispatchPointer(viewport, "pointercancel", { clientX: 0, clientY: 80 });
		} finally {
			restoreElementFromPoint();
		}
	});

	it("does not activate a pending pointer swipe after the primary button was released", () => {
		const button = document.createElement("button");
		button.textContent = "Action";
		const text = document.createTextNode("Selectable drawer text");
		const span = document.createElement("span");
		span.append(text);
		const wrapper = document.createElement("div");
		wrapper.append(button, span);
		const { popup, viewport } = mountSwipeCase({ children: wrapper });
		const selection = window.getSelection();
		if (!selection) throw new Error("Selection API is unavailable");
		const range = document.createRange();
		range.setStart(text, 0);
		range.setEnd(text, 10);
		selection.addRange(range);
		let hitTarget: Element = button;
		const restoreElementFromPoint = mockElementFromPointGetter(() => hitTarget);

		try {
			dispatchPointer(button, "pointerdown", { clientX: 0, clientY: 0 });
			hitTarget = popup;
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 80 }, { buttons: 0 });
		} finally {
			restoreElementFromPoint();
		}

		expect(selection.toString()).toBe("Selectable");
	});

	it("starts a pointer swipe inside a cross-axis scroller", () => {
		const scroller = document.createElement("div");
		scroller.style.overflowX = "auto";
		Object.defineProperties(scroller, {
			clientWidth: { configurable: true, value: 100 },
			scrollWidth: { configurable: true, value: 300 },
		});
		const { backdrop, viewport } = mountSwipeCase({ children: scroller });
		const restoreElementFromPoint = mockElementFromPoint(scroller);

		try {
			dispatchPointer(scroller, "pointerdown", { clientX: 0, clientY: 0 });
			expect(backdrop.getAttribute("data-swiping")).toBe("");
			dispatchPointer(viewport, "pointercancel", { clientX: 0, clientY: 0 });
		} finally {
			restoreElementFromPoint();
		}
	});

	it("does not start a non-touch swipe after a pointer leaves Drawer.Content", () => {
		dispose?.();
		dispose = render(
			() => (
				<Drawer.Root defaultOpen>
					<Drawer.Portal>
						<Drawer.Backdrop data-testid="backdrop" />
						<Drawer.Viewport data-testid="viewport">
							<Drawer.Popup data-testid="popup">
								<Drawer.Content data-testid="content">Content</Drawer.Content>
							</Drawer.Popup>
						</Drawer.Viewport>
					</Drawer.Portal>
				</Drawer.Root>
			),
			container,
		);
		const content = document.querySelector<HTMLElement>("[data-testid=content]");
		const backdrop = document.querySelector<HTMLElement>("[data-testid=backdrop]");
		const popup = document.querySelector<HTMLElement>("[data-testid=popup]");
		const viewport = document.querySelector<HTMLElement>("[data-testid=viewport]");
		if (!content || !backdrop || !popup || !viewport) {
			throw new Error("Drawer content fixture did not render");
		}
		let hitTarget: Element = content;
		const restoreElementFromPoint = mockElementFromPointGetter(() => hitTarget);

		try {
			dispatchPointer(content, "pointerdown", { clientX: 0, clientY: 0 });
			hitTarget = popup;
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 80 });
			dispatchPointer(viewport, "pointerup", { clientX: 0, clientY: 80 });
		} finally {
			restoreElementFromPoint();
		}

		expect(backdrop.hasAttribute("data-swiping")).toBe(false);
	});

	it("does not start a pointer swipe after leaving a data-base-ui-swipe-ignore target", () => {
		const ignored = document.createElement("div");
		ignored.setAttribute("data-base-ui-swipe-ignore", "");
		const { backdrop, popup, viewport } = mountSwipeCase({ children: ignored });
		let hitTarget: Element = ignored;
		const restoreElementFromPoint = mockElementFromPointGetter(() => hitTarget);

		try {
			dispatchPointer(ignored, "pointerdown", { clientX: 0, clientY: 0 });
			hitTarget = popup;
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 80 });
			dispatchPointer(viewport, "pointerup", { clientX: 0, clientY: 80 });
		} finally {
			restoreElementFromPoint();
		}

		expect(backdrop.hasAttribute("data-swiping")).toBe(false);
	});

	it("starts touch swipes from interactive elements", () => {
		const button = document.createElement("button");
		button.textContent = "Action";
		const { backdrop } = mountSwipeCase({ children: button });
		const restoreElementFromPoint = mockElementFromPoint(button);

		try {
			dispatchTouch(button, "touchstart", { clientX: 0, clientY: 0 });
		} finally {
			restoreElementFromPoint();
		}

		expect(backdrop.getAttribute("data-swiping")).toBe("");
	});

	it("does not start a touch swipe when an expanded selection overlaps the popup", () => {
		const { backdrop, popup, viewport } = mountSwipeCase();
		const selection = {
			anchorNode: container,
			focusNode: document.body,
			isCollapsed: false,
			containsNode: vi.fn((node: Node) => node === popup),
		} as unknown as Selection;
		const selectionSpy = vi.spyOn(document, "getSelection").mockReturnValue(selection);
		const restoreElementFromPoint = mockElementFromPoint(popup);

		try {
			dispatchTouch(viewport, "touchstart", { clientX: 0, clientY: 0 });
			dispatchTouch(viewport, "touchmove", { clientX: 0, clientY: 120 });
		} finally {
			restoreElementFromPoint();
			selectionSpy.mockRestore();
		}

		expect(selection.containsNode).toHaveBeenCalledWith(popup, true);
		expect(backdrop.hasAttribute("data-swiping")).toBe(false);
	});

	it("honors data-base-ui-swipe-ignore but not legacy data-swipe-ignore", () => {
		const ignored = document.createElement("div");
		ignored.setAttribute("data-base-ui-swipe-ignore", "");
		const legacy = document.createElement("div");
		legacy.setAttribute("data-swipe-ignore", "");
		const wrapper = document.createElement("div");
		wrapper.append(ignored, legacy);
		const { backdrop } = mountSwipeCase({ children: wrapper });

		let restoreElementFromPoint = mockElementFromPoint(ignored);
		dispatchTouch(ignored, "touchstart", { clientX: 0, clientY: 0 });
		restoreElementFromPoint();
		expect(backdrop.hasAttribute("data-swiping")).toBe(false);

		restoreElementFromPoint = mockElementFromPoint(legacy);
		dispatchTouch(legacy, "touchstart", { clientX: 0, clientY: 0 });
		restoreElementFromPoint();
		expect(backdrop.getAttribute("data-swiping")).toBe("");
	});

	it("does not start a touch swipe from a native range input", () => {
		const input = document.createElement("input");
		input.type = "range";
		const { backdrop } = mountSwipeCase({ children: input });
		const restoreElementFromPoint = mockElementFromPoint(input);

		try {
			dispatchTouch(input, "touchstart", { clientX: 0, clientY: 0 });
		} finally {
			restoreElementFromPoint();
		}

		expect(backdrop.hasAttribute("data-swiping")).toBe(false);
	});

	it("does not jump when a touch starts outside the popup and then enters it", () => {
		const { backdrop, popup, viewport } = mountSwipeCase();
		let hitTarget: Element = viewport;
		const restoreElementFromPoint = mockElementFromPointGetter(() => hitTarget);

		try {
			dispatchTouch(viewport, "touchstart", { clientX: 0, clientY: 0 });
			hitTarget = popup;
			dispatchTouch(viewport, "touchmove", { clientX: 0, clientY: 120 });

			expect(backdrop.getAttribute("data-swiping")).toBe("");
			expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("0px");
		} finally {
			restoreElementFromPoint();
		}
	});

	it("dismisses after a touch enters the popup and continues in the dismiss direction", () => {
		const onOpenChange = vi.fn();
		const { popup, viewport } = mountSwipeCase({ onOpenChange });
		let hitTarget: Element = viewport;
		const restoreElementFromPoint = mockElementFromPointGetter(() => hitTarget);

		try {
			dispatchTouch(viewport, "touchstart", { clientX: 0, clientY: 0 });
			hitTarget = popup;
			dispatchTouch(viewport, "touchmove", { clientX: 0, clientY: 120 });
			dispatchTouch(viewport, "touchmove", { clientX: 0, clientY: 250 });
			dispatchTouch(viewport, "touchend", { clientX: 0, clientY: 250 });
		} finally {
			restoreElementFromPoint();
		}

		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it("takes over a touch gesture only after scrollable content reaches the dismiss edge", () => {
		const scroller = document.createElement("div");
		scroller.style.overflowY = "auto";
		Object.defineProperties(scroller, {
			clientHeight: { configurable: true, value: 100 },
			scrollHeight: { configurable: true, value: 300 },
		});
		const { backdrop } = mountSwipeCase({ children: scroller });
		const restoreElementFromPoint = mockElementFromPoint(scroller);

		try {
			scroller.scrollTop = 40;
			dispatchTouch(scroller, "touchstart", { clientX: 0, clientY: 100 });
			dispatchTouch(scroller, "touchmove", { clientX: 0, clientY: 140 });
			expect(backdrop.hasAttribute("data-swiping")).toBe(false);
			dispatchTouch(scroller, "touchend", { clientX: 0, clientY: 140 });

			scroller.scrollTop = 0;
			dispatchTouch(scroller, "touchstart", { clientX: 0, clientY: 100 });
			const edgeMove = dispatchTouch(scroller, "touchmove", { clientX: 0, clientY: 140 });
			dispatchTouch(scroller, "touchmove", { clientX: 0, clientY: 190 });
			expect(edgeMove.defaultPrevented).toBe(true);
			expect(backdrop.getAttribute("data-swiping")).toBe("");
		} finally {
			restoreElementFromPoint();
		}
	});

	it("does not swipe after a touch scroller stops overflowing", () => {
		const scroller = document.createElement("div");
		scroller.style.overflowY = "auto";
		Object.defineProperties(scroller, {
			clientHeight: { configurable: true, value: 100 },
			scrollHeight: { configurable: true, value: 200, writable: true },
		});
		const { backdrop } = mountSwipeCase({ children: scroller });
		const restoreElementFromPoint = mockElementFromPoint(scroller);

		try {
			dispatchTouch(scroller, "touchstart", { clientX: 0, clientY: 100 });
			Object.defineProperty(scroller, "scrollHeight", { configurable: true, value: 100 });
			const move = dispatchTouch(scroller, "touchmove", { clientX: 0, clientY: 120 });

			expect(move.defaultPrevented).toBe(true);
			expect(backdrop.hasAttribute("data-swiping")).toBe(false);
		} finally {
			restoreElementFromPoint();
		}
	});

	it("does not claim a non-cancelable touch gesture at a scroll edge", () => {
		const scroller = document.createElement("div");
		scroller.style.overflowY = "auto";
		Object.defineProperties(scroller, {
			clientHeight: { configurable: true, value: 100 },
			scrollHeight: { configurable: true, value: 300 },
		});
		scroller.scrollTop = 0;
		const { backdrop } = mountSwipeCase({ children: scroller });
		const restoreElementFromPoint = mockElementFromPoint(scroller);

		try {
			dispatchTouch(scroller, "touchstart", { clientX: 0, clientY: 100 });
			const move = dispatchTouch(
				scroller,
				"touchmove",
				{ clientX: 0, clientY: 140 },
				{ cancelable: false },
			);

			expect(move.defaultPrevented).toBe(false);
			expect(backdrop.hasAttribute("data-swiping")).toBe(false);
		} finally {
			restoreElementFromPoint();
		}
	});

	it("leaves pinch zoom touchmove to the browser", () => {
		const { popup, viewport } = mountSwipeCase();
		const restoreElementFromPoint = mockElementFromPoint(popup);
		const event = new Event("touchmove", { bubbles: true, cancelable: true });
		const firstTouch = createTouch(viewport, { clientX: 0, clientY: 0 });
		const secondTouch =
			typeof Touch === "function"
				? new Touch({ identifier: 2, target: viewport, clientX: 10, clientY: 10 })
				: { target: viewport, clientX: 10, clientY: 10 };
		Object.defineProperty(event, "touches", {
			configurable: true,
			value: [firstTouch, secondTouch],
		});

		try {
			viewport.dispatchEvent(event);
		} finally {
			restoreElementFromPoint();
		}

		expect(event.defaultPrevented).toBe(false);
	});

	it("ignores pointer swipes while a closed drawer remains mounted", () => {
		const onOpenChange = vi.fn();
		const { backdrop, popup, viewport } = mountSwipeCase({
			keepMounted: true,
			open: false,
			onOpenChange,
		});
		const restoreElementFromPoint = mockElementFromPoint(popup);

		try {
			dispatchPointer(viewport, "pointerdown", { clientX: 0, clientY: 0 });
			dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 200 });
			dispatchPointer(viewport, "pointerup", { clientX: 0, clientY: 200 });
		} finally {
			restoreElementFromPoint();
		}

		expect(backdrop.hasAttribute("data-swiping")).toBe(false);
		expect(onOpenChange).not.toHaveBeenCalled();
	});

	it("clears backdrop swipe state when the drawer unmounts mid-swipe", () => {
		const [mounted, setMounted] = createSignal(true);
		let backdrop: HTMLElement | undefined;
		let popup: HTMLElement | undefined;
		let viewport: HTMLElement | undefined;
		dispose = render(
			() => (
				<>
					{mounted() && (
						<Drawer.Root defaultOpen>
							<Drawer.Portal>
								<Drawer.Backdrop ref={(element) => (backdrop = element)} />
								<Drawer.Viewport ref={(element) => (viewport = element)}>
									<Drawer.Popup ref={(element) => (popup = element)} />
								</Drawer.Viewport>
							</Drawer.Portal>
						</Drawer.Root>
					)}
				</>
			),
			container,
		);
		if (!backdrop || !popup || !viewport) throw new Error("Drawer refs were not assigned");
		const restoreElementFromPoint = mockElementFromPoint(popup);

		try {
			dispatchPointer(viewport, "pointerdown", { clientX: 0, clientY: 0 });
			expect(backdrop.getAttribute("data-swiping")).toBe("");
			setMounted(false);
			expect(backdrop.hasAttribute("data-swiping")).toBe(false);
		} finally {
			restoreElementFromPoint();
		}
	});

	it("preserves text selection outside the popup and on touch swipe start", () => {
		const outside = document.createElement("span");
		outside.textContent = "Outside selection";
		container.append(outside);
		const { popup, viewport } = mountSwipeCase();
		const text = outside.firstChild;
		const selection = window.getSelection();
		if (!text || !selection) throw new Error("Selection API is unavailable");
		const range = document.createRange();
		range.setStart(text, 0);
		range.setEnd(text, 7);
		selection.addRange(range);
		let restoreElementFromPoint = mockElementFromPoint(popup);

		dispatchPointer(viewport, "pointerdown", { clientX: 0, clientY: 0 });
		restoreElementFromPoint();
		expect(selection.toString()).toBe("Outside");
		dispatchPointer(viewport, "pointercancel", { clientX: 0, clientY: 0 });

		selection.removeAllRanges();
		const popupText = document.createTextNode("Popup selection");
		popup.append(popupText);
		const popupRange = document.createRange();
		popupRange.setStart(popupText, 0);
		popupRange.setEnd(popupText, 5);
		selection.addRange(popupRange);
		restoreElementFromPoint = mockElementFromPoint(popup);
		dispatchTouch(viewport, "touchstart", { clientX: 0, clientY: 0 });
		restoreElementFromPoint();
		expect(selection.toString()).toBe("Popup");
	});

	it("uses shadow-root hit testing for touch swipe targets", () => {
		const host = document.body.appendChild(document.createElement("div"));
		const shadowRoot = host.attachShadow({ mode: "open" });
		let target: HTMLElement | undefined;
		let ignored: HTMLElement | undefined;
		let backdrop: HTMLElement | undefined;
		dispose = render(
			() => (
				<Drawer.Root defaultOpen>
					<Drawer.Portal container={shadowRoot}>
						<Drawer.Backdrop ref={(element) => (backdrop = element)} />
						<Drawer.Viewport>
							<Drawer.Popup>
								<div ref={(element) => (target = element)}>Target</div>
								<div data-base-ui-swipe-ignore ref={(element) => (ignored = element)}>
									Ignored
								</div>
							</Drawer.Popup>
						</Drawer.Viewport>
					</Drawer.Portal>
				</Drawer.Root>
			),
			container,
		);
		if (!target || !ignored || !backdrop) throw new Error("Shadow fixture did not render");
		const original = shadowRoot.elementFromPoint?.bind(shadowRoot);
		Object.defineProperty(shadowRoot, "elementFromPoint", {
			configurable: true,
			value: () => ignored,
		});
		dispatchTouch(ignored, "touchstart", { clientX: 0, clientY: 0 });
		expect(backdrop.hasAttribute("data-swiping")).toBe(false);

		Object.defineProperty(shadowRoot, "elementFromPoint", {
			configurable: true,
			value: () => target,
		});
		dispatchTouch(target, "touchstart", { clientX: 0, clientY: 0 });
		expect(backdrop.getAttribute("data-swiping")).toBe("");
		Object.defineProperty(shadowRoot, "elementFromPoint", {
			configurable: true,
			value: original,
		});
		host.remove();
	});

	it.each(["down", "up", "left", "right"] as const)(
		"dismisses a %s drawer after its touch scroller reaches the dismiss edge",
		(direction) => {
			const scroller = document.createElement("div");
			const horizontal = direction === "left" || direction === "right";
			if (horizontal) scroller.style.overflowX = "auto";
			else scroller.style.overflowY = "auto";
			Object.defineProperties(scroller, {
				clientHeight: { configurable: true, value: 100 },
				clientWidth: { configurable: true, value: 100 },
				scrollHeight: { configurable: true, value: horizontal ? 100 : 300 },
				scrollWidth: { configurable: true, value: horizontal ? 300 : 100 },
			});
			if (direction === "up") scroller.scrollTop = 200;
			if (direction === "left") scroller.scrollLeft = 200;
			const onOpenChange = vi.fn();
			mountSwipeCase({ children: scroller, direction, onOpenChange });
			const restoreElementFromPoint = mockElementFromPoint(scroller);
			const points = movementFor(direction, 130);

			try {
				dispatchTouch(scroller, "touchstart", {
					clientX: points.start.clientX,
					clientY: points.start.clientY,
				});
				dispatchTouch(scroller, "touchmove", {
					clientX: points.warmup.clientX,
					clientY: points.warmup.clientY,
				});
				dispatchTouch(scroller, "touchmove", {
					clientX: points.end.clientX,
					clientY: points.end.clientY,
				});
				dispatchTouch(scroller, "touchend", {
					clientX: points.end.clientX,
					clientY: points.end.clientY,
				});
			} finally {
				restoreElementFromPoint();
			}
			expect(onOpenChange).toHaveBeenCalledWith(false);
		},
	);

	it("yields to cross-axis scrolling and claims the drawer axis after the slop", () => {
		const horizontalScroller = document.createElement("div");
		horizontalScroller.style.overflowX = "auto";
		Object.defineProperties(horizontalScroller, {
			clientWidth: { configurable: true, value: 100 },
			scrollWidth: { configurable: true, value: 300 },
		});
		const { popup } = mountSwipeCase({ children: horizontalScroller });
		let restoreElementFromPoint = mockElementFromPoint(horizontalScroller);
		dispatchTouch(horizontalScroller, "touchstart", { clientX: 0, clientY: 0 });
		const crossMove = dispatchTouch(horizontalScroller, "touchmove", {
			clientX: 20,
			clientY: 2,
		});
		dispatchTouch(horizontalScroller, "touchmove", { clientX: 20, clientY: 80 });
		restoreElementFromPoint();
		expect(crossMove.defaultPrevented).toBe(false);
		expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).toBe("0px");
		dispose?.();

		const secondScroller = document.createElement("div");
		secondScroller.style.overflowX = "auto";
		Object.defineProperties(secondScroller, {
			clientWidth: { configurable: true, value: 100 },
			scrollWidth: { configurable: true, value: 300 },
		});
		const second = mountSwipeCase({ children: secondScroller });
		restoreElementFromPoint = mockElementFromPoint(secondScroller);
		dispatchTouch(secondScroller, "touchstart", { clientX: 0, clientY: 0 });
		const drawerMove = dispatchTouch(secondScroller, "touchmove", {
			clientX: 2,
			clientY: 20,
		});
		dispatchTouch(secondScroller, "touchmove", { clientX: 2, clientY: 80 });
		restoreElementFromPoint();
		expect(drawerMove.defaultPrevented).toBe(true);
		expect(second.popup.style.getPropertyValue("--drawer-swipe-movement-y")).not.toBe("0px");
	});

	it("treats pen interaction on Drawer.Content as non-touch", () => {
		dispose?.();
		dispose = render(
			() => (
				<Drawer.Root defaultOpen>
					<Drawer.Portal>
						<Drawer.Backdrop data-testid="backdrop" />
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
		const content = document.querySelector<HTMLElement>("[data-testid=content]");
		const backdrop = document.querySelector<HTMLElement>("[data-testid=backdrop]");
		if (!content || !backdrop) throw new Error("Pen fixture did not render");
		const restoreElementFromPoint = mockElementFromPoint(content);
		dispatchPointer(content, "pointerdown", { clientX: 0, clientY: 0 }, { pointerType: "pen" });
		dispatchTouch(content, "touchstart", { clientX: 0, clientY: 0 });
		restoreElementFromPoint();
		expect(backdrop.hasAttribute("data-swiping")).toBe(false);
	});

	it("ends a pointer drag when the primary mouse button is released during pointermove", () => {
		const onOpenChange = vi.fn();
		const { popup, viewport } = mountSwipeCase({ onOpenChange });
		const restoreElementFromPoint = mockElementFromPoint(popup);
		dispatchPointer(viewport, "pointerdown", { clientX: 0, clientY: 0 });
		dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 1 });
		dispatchPointer(viewport, "pointermove", { clientX: 0, clientY: 140 }, { buttons: 0 });
		restoreElementFromPoint();
		expect(onOpenChange).toHaveBeenCalledWith(false);
	});

	it("retains swipe-dismiss state while a dismissed drawer is kept mounted", () => {
		const { popup, viewport } = mountSwipeCase({ keepMounted: true });
		const restoreElementFromPoint = mockElementFromPoint(popup);
		try {
			pointerSwipe(viewport, "down", 120);
		} finally {
			restoreElementFromPoint();
		}
		expect(popup.hidden).toBe(true);
		expect(popup.getAttribute("data-swipe-dismiss")).toBe("");
		expect(popup.style.getPropertyValue("--drawer-swipe-movement-y")).not.toBe("0px");
	});
});
