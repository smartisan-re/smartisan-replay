import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eventOccurredInside } from "./eventOccurredInside.ts";
import { registerOverlayLayer } from "./OverlayStack.ts";

let inside: HTMLDivElement;
let outside: HTMLButtonElement;
let unregister: (() => void) | undefined;

beforeEach(() => {
	inside = document.createElement("div");
	outside = document.createElement("button");
	document.body.append(inside, outside);
});

afterEach(() => {
	unregister?.();
	unregister = undefined;
	inside.remove();
	outside.remove();
});

function pointerEvent(
	target: Element,
	type: "pointerdown" | "pointermove" | "pointerup",
	options: PointerEventInit = {},
): void {
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			button: 0,
			isPrimary: true,
			pointerId: 1,
			pointerType: "mouse",
			...options,
		}),
	);
}

function click(target: Element, detail = 1): void {
	target.dispatchEvent(new MouseEvent("click", { bubbles: true, button: 0, detail }));
}

describe("OverlayStack outside press", () => {
	it("waits for an intentional click and suppresses a drag that began inside", () => {
		const onDismiss = vi.fn();
		unregister = registerOverlayLayer(document, {
			contains: (event) => eventOccurredInside(event, inside),
			onDismiss,
			outsidePress: { behavior: () => "intentional" },
		});

		pointerEvent(inside, "pointerdown");
		pointerEvent(outside, "pointerup");
		click(outside);
		expect(onDismiss).not.toHaveBeenCalled();

		pointerEvent(outside, "pointerdown");
		expect(onDismiss).not.toHaveBeenCalled();
		pointerEvent(outside, "pointerup");
		click(outside);
		expect(onDismiss).toHaveBeenCalledOnce();
	});

	it("accepts a virtual intentional click without a pointer press", () => {
		const onDismiss = vi.fn();
		unregister = registerOverlayLayer(document, {
			contains: (event) => eventOccurredInside(event, inside),
			onDismiss,
			outsidePress: { behavior: () => "intentional" },
		});

		click(outside, 0);
		expect(onDismiss).toHaveBeenCalledOnce();
	});

	it("dismisses sloppy mouse on pointerdown but touch on pointerup", () => {
		const onDismiss = vi.fn();
		unregister = registerOverlayLayer(document, {
			contains: (event) => eventOccurredInside(event, inside),
			onDismiss,
			outsidePress: { behavior: () => "sloppy" },
		});

		pointerEvent(outside, "pointerdown");
		expect(onDismiss).toHaveBeenCalledOnce();
		onDismiss.mockClear();

		pointerEvent(outside, "pointerdown", { pointerId: 2, pointerType: "touch" });
		expect(onDismiss).not.toHaveBeenCalled();
		pointerEvent(outside, "pointerup", { pointerId: 2, pointerType: "touch" });
		expect(onDismiss).toHaveBeenCalledOnce();
	});

	it("rejects non-primary and non-main pointer presses", () => {
		const onDismiss = vi.fn();
		unregister = registerOverlayLayer(document, {
			contains: (event) => eventOccurredInside(event, inside),
			onDismiss,
			outsidePress: { behavior: () => "sloppy" },
		});

		pointerEvent(outside, "pointerdown", { button: 2 });
		pointerEvent(outside, "pointerdown", { isPrimary: false, pointerType: "mouse" });
		expect(onDismiss).not.toHaveBeenCalled();
	});

	it("allows a layer to accept a primary secondary-button press", () => {
		const onDismiss = vi.fn();
		unregister = registerOverlayLayer(document, {
			contains: (event) => eventOccurredInside(event, inside),
			onDismiss,
			outsidePress: {
				behavior: () => "sloppy",
				isEligible: (event) => event.isPrimary && (event.button === 0 || event.button === 2),
			},
		});

		pointerEvent(outside, "pointerdown", { button: 2 });
		expect(onDismiss).toHaveBeenCalledOnce();
	});
});
