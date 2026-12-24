import type { OverlayScopeContextValue } from "./OverlayScopeContext.tsx";

export type OverlayDismissReason = "escape-key" | "outside-press";
export type OutsidePressType = "intentional" | "sloppy";
export type OutsidePressBehavior =
	| OutsidePressType
	| { mouse: OutsidePressType; touch: OutsidePressType };

export interface OverlayOutsidePress {
	behavior: () => OutsidePressBehavior;
	isEligible?: (event: PointerEvent) => boolean;
	shouldDismiss?: (event: MouseEvent | PointerEvent) => boolean;
}

export interface OverlayLayer {
	contains: (event: Event) => boolean;
	onDismiss: (reason: OverlayDismissReason, event: Event) => void;
	outsidePress?: OverlayOutsidePress;
	scope?: OverlayScopeContextValue;
}

interface DocumentOverlayStack {
	layers: OverlayLayer[];
	dispose: () => void;
}

interface PointerPressSession {
	button: number;
	canceled: boolean;
	dismissed: boolean;
	eligible: boolean;
	layer: OverlayLayer | undefined;
	pointerId: number;
	pointerType: string;
	startTime: number;
	startX: number;
	startY: number;
	startedInside: boolean;
}

const overlayStacks = new WeakMap<Document, DocumentOverlayStack>();

function topLayerForPointer(
	stack: DocumentOverlayStack,
	target: EventTarget | null,
): OverlayLayer | undefined {
	for (let index = stack.layers.length - 1; index >= 0; index -= 1) {
		const layer = stack.layers[index];
		if (layer?.scope?.contains(target)) return layer;
	}
	for (let index = stack.layers.length - 1; index >= 0; index -= 1) {
		const layer = stack.layers[index];
		if (layer && !layer.scope) return layer;
	}
	return undefined;
}

function topLayerForEscape(
	stack: DocumentOverlayStack,
	ownerDocument: Document,
): OverlayLayer | undefined {
	const activeElement = ownerDocument.activeElement;
	for (let index = stack.layers.length - 1; index >= 0; index -= 1) {
		const layer = stack.layers[index];
		if (layer?.scope?.containsEscapeTarget(activeElement)) return layer;
	}
	for (let index = stack.layers.length - 1; index >= 0; index -= 1) {
		const layer = stack.layers[index];
		if (layer && !layer.scope) return layer;
	}
	return undefined;
}

function createDocumentOverlayStack(ownerDocument: Document): DocumentOverlayStack {
	const stack: DocumentOverlayStack = {
		layers: [],
		dispose: () => {},
	};

	let pointerPress: PointerPressSession | undefined;
	const activeTouchPointers = new Set<number>();

	const pressType = (layer: OverlayLayer, pointerType: string): OutsidePressType => {
		const behavior = layer.outsidePress?.behavior() ?? "sloppy";
		if (typeof behavior === "string") return behavior;
		return pointerType === "touch" ? behavior.touch : behavior.mouse;
	};

	const isPrimaryMainButton = (event: PointerEvent) =>
		event.button === 0 && (event.isPrimary || event.pointerType === "");
	const isEligiblePress = (layer: OverlayLayer | undefined, event: PointerEvent) =>
		layer?.outsidePress?.isEligible?.(event) ?? isPrimaryMainButton(event);

	const requestOutsideDismissal = (
		layer: OverlayLayer,
		event: MouseEvent | PointerEvent,
	): boolean => {
		if (!layer.outsidePress || layer.contains(event)) return false;
		if (layer.outsidePress.shouldDismiss && !layer.outsidePress.shouldDismiss(event)) return false;
		layer.onDismiss("outside-press", event);
		return true;
	};

	const handlePointerDown = (event: PointerEvent) => {
		if (event.pointerType === "touch") {
			activeTouchPointers.add(event.pointerId);
			if (activeTouchPointers.size > 1 && pointerPress?.pointerType === "touch") {
				pointerPress.canceled = true;
			}
		}

		const layer = topLayerForPointer(stack, event.target);
		pointerPress = {
			button: event.button,
			canceled: false,
			dismissed: false,
			eligible: isEligiblePress(layer, event),
			layer,
			pointerId: event.pointerId,
			pointerType: event.pointerType,
			startTime: Date.now(),
			startX: event.clientX,
			startY: event.clientY,
			startedInside: layer?.contains(event) ?? false,
		};

		if (
			!layer?.outsidePress ||
			!pointerPress.eligible ||
			pointerPress.startedInside ||
			pressType(layer, event.pointerType) !== "sloppy" ||
			event.pointerType === "touch"
		) {
			return;
		}
		pointerPress.dismissed = requestOutsideDismissal(layer, event);
	};

	const handlePointerMove = (event: PointerEvent) => {
		const press = pointerPress;
		if (
			!press ||
			press.pointerId !== event.pointerId ||
			press.pointerType !== "touch" ||
			press.canceled ||
			press.dismissed ||
			!press.eligible ||
			!press.layer?.outsidePress ||
			press.startedInside ||
			pressType(press.layer, "touch") !== "sloppy"
		) {
			return;
		}
		const distance = Math.hypot(event.clientX - press.startX, event.clientY - press.startY);
		if (distance <= 10) return;
		press.dismissed = requestOutsideDismissal(press.layer, event);
	};

	const handlePointerEnd = (event: PointerEvent) => {
		if (event.pointerType === "touch") activeTouchPointers.delete(event.pointerId);
		const press = pointerPress;
		if (!press || press.pointerId !== event.pointerId) return;
		if (event.type === "pointercancel") {
			press.canceled = true;
			return;
		}
		if (
			press.pointerType !== "touch" ||
			press.canceled ||
			press.dismissed ||
			!press.eligible ||
			press.startedInside ||
			!press.layer?.outsidePress ||
			pressType(press.layer, "touch") !== "sloppy" ||
			Date.now() - press.startTime > 1000
		) {
			return;
		}
		press.dismissed = requestOutsideDismissal(press.layer, event);
	};

	const handleClick = (event: MouseEvent) => {
		if (event.button !== 0) return;
		const layer = topLayerForPointer(stack, event.target);
		if (
			!layer?.outsidePress ||
			pressType(layer, pointerPress?.pointerType ?? "mouse") !== "intentional"
		) {
			return;
		}
		if (layer.contains(event)) return;

		const virtualClick = event.detail === 0;
		if (!virtualClick) {
			if (
				!pointerPress ||
				pointerPress.layer !== layer ||
				!pointerPress.eligible ||
				pointerPress.canceled ||
				pointerPress.startedInside
			) {
				return;
			}
		}
		requestOutsideDismissal(layer, event);
	};

	const handleKeyDown = (event: KeyboardEvent) => {
		if (event.key !== "Escape" || event.defaultPrevented) return;
		const layer = topLayerForEscape(stack, ownerDocument);
		if (!layer) return;
		event.preventDefault();
		layer.onDismiss("escape-key", event);
	};

	ownerDocument.addEventListener("pointerdown", handlePointerDown, true);
	ownerDocument.addEventListener("pointermove", handlePointerMove, true);
	ownerDocument.addEventListener("pointerup", handlePointerEnd, true);
	ownerDocument.addEventListener("pointercancel", handlePointerEnd, true);
	ownerDocument.addEventListener("click", handleClick, true);
	ownerDocument.addEventListener("keydown", handleKeyDown);
	stack.dispose = () => {
		ownerDocument.removeEventListener("pointerdown", handlePointerDown, true);
		ownerDocument.removeEventListener("pointermove", handlePointerMove, true);
		ownerDocument.removeEventListener("pointerup", handlePointerEnd, true);
		ownerDocument.removeEventListener("pointercancel", handlePointerEnd, true);
		ownerDocument.removeEventListener("click", handleClick, true);
		ownerDocument.removeEventListener("keydown", handleKeyDown);
	};

	return stack;
}

/**
 * Registers an open overlay in a document-wide stack.
 *
 * Only the most recently registered layer handles Escape and outside presses.
 */
export function registerOverlayLayer(ownerDocument: Document, layer: OverlayLayer): () => void {
	let stack = overlayStacks.get(ownerDocument);
	if (!stack) {
		stack = createDocumentOverlayStack(ownerDocument);
		overlayStacks.set(ownerDocument, stack);
	}

	stack.layers.push(layer);

	return () => {
		const index = stack.layers.lastIndexOf(layer);
		if (index !== -1) stack.layers.splice(index, 1);
		if (stack.layers.length !== 0) return;
		stack.dispose();
		overlayStacks.delete(ownerDocument);
	};
}
