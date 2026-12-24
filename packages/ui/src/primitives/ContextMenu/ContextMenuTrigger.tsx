import type { VirtualElement } from "@floating-ui/dom";
import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, onMount, splitProps } from "solid-js";
import {
	useRender,
	type ElementOf,
	type PropsOf,
	type RenderProp,
} from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useMenuRootContext } from "../Menu/MenuRootContext.tsx";

type TriggerTag = "div" | "li";
// Keep shared DOM props concrete while Tag still selects the native attributes and ref.
type TriggerAttributes<Tag extends TriggerTag> = Omit<
	JSX.HTMLAttributes<ElementOf<Tag>>,
	"children" | "ref"
>;

export type ContextMenuTriggerProps<Tag extends TriggerTag = "div"> = Omit<
	useRender.ComponentProps<Tag>,
	keyof TriggerAttributes<Tag>
> &
	TriggerAttributes<Tag> & { disabled?: boolean } & (Tag extends "li"
		? { render: RenderProp<Tag> }
		: {});

const LONG_PRESS_DELAY = 500;
const LONG_PRESS_MOVE_THRESHOLD = 10;

function createPointAnchor(element: HTMLElement, x: number, y: number, size = 0): VirtualElement {
	return {
		contextElement: element,
		getBoundingClientRect: () => new DOMRect(x, y, size, size),
	};
}

/** A region that opens the menu at the pointer on right click. */
export function ContextMenuTrigger(props: ContextMenuTriggerProps<"div">): JSX.Element;
export function ContextMenuTrigger(props: ContextMenuTriggerProps<"li">): JSX.Element;
export function ContextMenuTrigger<Tag extends TriggerTag = "div">(
	props: ContextMenuTriggerProps<Tag>,
): JSX.Element {
	const context = useMenuRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"id",
		"tabIndex",
		"style",
		"disabled",
		"onContextMenu",
		"onKeyDown",
		"onTouchStart",
		"onTouchMove",
		"onTouchEnd",
		"onTouchCancel",
	]);
	let triggerElement: HTMLElement | undefined;
	let longPressTimer: number | undefined;
	let touchStart: { x: number; y: number } | undefined;

	const clearLongPress = () => {
		if (longPressTimer !== undefined) {
			triggerElement?.ownerDocument.defaultView?.clearTimeout(longPressTimer);
		}
		longPressTimer = undefined;
		touchStart = undefined;
	};

	onCleanup(() => {
		clearLongPress();
		if (context.triggerElement() === triggerElement) context.setTriggerElement(undefined);
	});

	const openAt = (x: number, y: number, anchorSize = 0) => {
		if (!triggerElement) return;
		context.setTriggerElement(triggerElement);
		context.setAnchorElement(createPointAnchor(triggerElement, x, y, anchorSize));
		if (!context.open()) {
			// Match the Menu primitive's context-menu semantics: opening focuses the
			// popup lifecycle anchor without selecting an item. Keyboard navigation or
			// pointer movement establishes the first highlighted item afterward.
			context.setOpen(true, { focus: "popup", restoreFocus: false });
		}
	};

	const handleContextMenuTriggerEvent = (event: MouseEvent) => {
		if (local.disabled || context.disabled() || !triggerElement) return;
		event.preventDefault();
		if (event.button === 2) {
			context.beginTriggerPress(event, { activationDelay: 0, minimumMovement: 1 });
			openAt(event.clientX, event.clientY);
		} else {
			openAt(event.clientX, event.clientY);
		}
	};

	onMount(() => {
		const ownerDocument = triggerElement?.ownerDocument;
		if (!ownerDocument) return;
		const handleDocumentContextMenu = (event: MouseEvent) => {
			if (local.disabled || context.disabled()) return;
			const target = event.target;
			const NodeConstructor = ownerDocument.defaultView?.Node;
			if (!NodeConstructor || !(target instanceof NodeConstructor)) return;
			if (triggerElement?.contains(target) || context.internalBackdropElement()?.contains(target)) {
				event.preventDefault();
			}
		};
		ownerDocument.addEventListener("contextmenu", handleDocumentContextMenu);
		onCleanup(() => ownerDocument.removeEventListener("contextmenu", handleDocumentContextMenu));
	});

	const handleTouchStart: JSX.EventHandler<ElementOf<Tag>, TouchEvent> = (event) => {
		if (
			local.disabled ||
			context.disabled() ||
			callHandler(event, local.onTouchStart) ||
			event.touches.length !== 1
		) {
			clearLongPress();
			return;
		}
		event.stopPropagation();
		const touch = event.touches[0];
		if (!touch) return;
		touchStart = { x: touch.clientX, y: touch.clientY };
		longPressTimer = event.currentTarget.ownerDocument.defaultView?.setTimeout(() => {
			longPressTimer = undefined;
			const point = touchStart;
			if (!point) return;
			openAt(point.x, point.y, 10);
		}, LONG_PRESS_DELAY);
	};

	const handleTouchMove: JSX.EventHandler<ElementOf<Tag>, TouchEvent> = (event) => {
		if (callHandler(event, local.onTouchMove)) return;
		if (event.touches.length !== 1 || !touchStart) {
			clearLongPress();
			return;
		}
		const touch = event.touches[0];
		if (
			!touch ||
			Math.abs(touch.clientX - touchStart.x) > LONG_PRESS_MOVE_THRESHOLD ||
			Math.abs(touch.clientY - touchStart.y) > LONG_PRESS_MOVE_THRESHOLD
		) {
			clearLongPress();
		}
	};

	const handleTouchEnd: JSX.EventHandler<ElementOf<Tag>, TouchEvent> = (event) => {
		if (callHandler(event, local.onTouchEnd)) return;
		clearLongPress();
	};

	const handleTouchCancel: JSX.EventHandler<ElementOf<Tag>, TouchEvent> = (event) => {
		if (callHandler(event, local.onTouchCancel)) return;
		clearLongPress();
	};

	const handleContextMenu: JSX.EventHandler<ElementOf<Tag>, PointerEvent> = (event) => {
		if (local.disabled || context.disabled() || callHandler(event, local.onContextMenu)) return;
		handleContextMenuTriggerEvent(event);
	};

	const handleKeyDown: JSX.EventHandler<ElementOf<Tag>, KeyboardEvent> = (event) => {
		if (local.disabled || context.disabled() || callHandler(event, local.onKeyDown)) return;
		if (event.key !== "ContextMenu" && !(event.key === "F10" && event.shiftKey)) return;
		event.preventDefault();
		const rect = event.currentTarget.getBoundingClientRect();
		openAt(rect.left, rect.bottom);
	};

	const element = useRender<Tag>({
		get render() {
			// A non-default tag requires render; only div can reach this fallback.
			return local.render ?? ("div" as Tag);
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: ElementOf<Tag>) => {
			triggerElement = element;
			context.setTriggerElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get id() {
				return local.id ?? context.triggerId;
			},
			get tabIndex() {
				return local.tabIndex;
			},
			get style(): JSX.CSSProperties | string | undefined {
				if (typeof local.style === "string") {
					return `${local.style};-webkit-touch-callout:none`;
				}
				return {
					...local.style,
					"-webkit-touch-callout": "none",
				};
			},
			onContextMenu: handleContextMenu,
			onKeyDown: handleKeyDown,
			onTouchStart: handleTouchStart,
			onTouchMove: handleTouchMove,
			onTouchEnd: handleTouchEnd,
			onTouchCancel: handleTouchCancel,
			get ["aria-controls"]() {
				return context.popupId;
			},
			get ["aria-expanded"]() {
				return context.open();
			},
			"aria-haspopup": "menu" as const,
			get ["aria-disabled"]() {
				return local.disabled || context.disabled() || undefined;
			},
		}) as PropsOf<Tag>,
	});

	return <>{element()}</>;
}

export namespace ContextMenuTrigger {
	export type Props<Tag extends TriggerTag = "div"> = ContextMenuTriggerProps<Tag>;
}
