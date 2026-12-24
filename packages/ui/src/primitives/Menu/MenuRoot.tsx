import type { ReferenceElement } from "@floating-ui/dom";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	onCleanup,
	type JSX,
} from "solid-js";
import { createModalIsolation } from "../internal/modal/createModalIsolation.ts";
import { createScrollLock } from "../internal/modal/createScrollLock.ts";
import { createDismissableLayer } from "../internal/overlay/createDismissableLayer.ts";
import { eventOccurredInside } from "../internal/overlay/eventOccurredInside.ts";
import {
	eventOccurredInOverlayPortalDescendants,
	getOverlayPortalNode,
} from "../internal/overlay/OverlayPortalContext.tsx";
import { useOverlayScopeContext } from "../internal/overlay/OverlayScopeContext.tsx";
import { createOpenTransition } from "../internal/transition/createOpenTransition.ts";
import {
	MenuRootContext,
	type MenuFocusTarget,
	type MenuInitialFocus,
	type MenuRootKind,
	type MenuRootContextValue,
	type MenuTriggerPressOptions,
	useMenuRootContext,
} from "./MenuRootContext.tsx";

export interface MenuRootProps {
	/** Whether the menu is initially open. @default false */
	defaultOpen?: boolean;
	/** Whether the menu is currently open. */
	open?: boolean;
	/** Called when an interaction requests that the open state changes. */
	onOpenChange?: (open: boolean) => void;
	/** Called after the Popup's enter or exit transition completes. */
	onOpenChangeComplete?: (open: boolean) => void;
	/** Whether the menu ignores user interaction. @default false */
	disabled?: boolean;
	/** Whether arrow-key navigation wraps at either end. @default true */
	loopFocus?: boolean;
	children?: JSX.Element;
}

export interface MenuSubmenuRootProps extends MenuRootProps {
	/** Delay before pointer hover opens the submenu, in milliseconds. @default 100 */
	openDelay?: number;
	/** Delay before the pointer leaving closes the submenu, in milliseconds. @default 200 */
	closeDelay?: number;
}

export function getNavigableMenuItems(popup: HTMLElement | undefined): HTMLElement[] {
	if (!popup) return [];
	return Array.from(
		popup.querySelectorAll<HTMLElement>(
			'[role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"]',
		),
	).filter(
		(item) =>
			!item.hidden &&
			!item.inert &&
			!(item instanceof HTMLButtonElement && item.disabled) &&
			item.closest('[role="menu"]') === popup,
	);
}

function createMenuRoot(
	props: MenuSubmenuRootProps,
	parent: MenuRootContextValue | undefined,
	kind: MenuRootKind,
): JSX.Element {
	const overlayScope = useOverlayScopeContext();
	const [uncontrolledOpen, setUncontrolledOpen] = createSignal(props.defaultOpen ?? false);
	const [restoreFocus, setRestoreFocus] = createSignal(false);
	const [initialFocus, setInitialFocus] = createSignal<MenuInitialFocus>(
		parent ? false : kind === "context-menu" ? "popup" : "first",
	);
	const [anchorElement, setAnchorElement] = createSignal<ReferenceElement>();
	const [triggerElement, setTriggerElement] = createSignal<HTMLElement>();
	const [returnFocusElement, setReturnFocusElement] = createSignal<HTMLElement>();
	const [positionerElement, setPositionerElement] = createSignal<HTMLElement>();
	const [internalBackdropElement, setInternalBackdropElement] = createSignal<HTMLElement>();
	const [portalElement, setPortalElement] = createSignal<HTMLElement>();
	const [popupElement, setPopupElement] = createSignal<HTMLElement>();
	const [openSubmenu, setOpenSubmenu] = createSignal<MenuRootContextValue>();
	const [activeItem, setActiveItem] = createSignal<HTMLElement | null>(null);
	const [pointerNavigation, setPointerNavigation] = createSignal(true);
	const open = createMemo(() => props.open ?? uncontrolledOpen());
	const disabled = createMemo(() => props.disabled ?? false);
	const loopFocus = createMemo(() => props.loopFocus ?? true);
	const uniqueId = createUniqueId();
	const popupId = `menu-${uniqueId}`;
	const triggerId = `menu-trigger-${uniqueId}`;
	const transition = createOpenTransition({
		open,
		anchor: popupElement,
		onOpenChangeComplete: () => props.onOpenChangeComplete,
	});
	let openTimer: number | undefined;
	let closeTimer: number | undefined;
	let triggerPressTimer: number | undefined;
	let removeTriggerPressListener: (() => void) | undefined;
	let triggerPressSession:
		| {
				activationAllowed: boolean;
				button: number;
				minimumMovement: number;
				startX: number;
				startY: number;
		  }
		| undefined;
	let context: MenuRootContextValue;

	const ownerWindow = () =>
		triggerElement()?.ownerDocument.defaultView ?? popupElement()?.ownerDocument.defaultView;

	const cancelHoverTimers = () => {
		if (openTimer !== undefined) ownerWindow()?.clearTimeout(openTimer);
		if (closeTimer !== undefined) ownerWindow()?.clearTimeout(closeTimer);
		openTimer = undefined;
		closeTimer = undefined;
	};

	const cancelTreeHoverTimers = () => {
		cancelHoverTimers();
		parent?.cancelTreeHoverTimers();
	};

	const cancelTriggerPress = () => {
		if (triggerPressTimer !== undefined) ownerWindow()?.clearTimeout(triggerPressTimer);
		triggerPressTimer = undefined;
		triggerPressSession = undefined;
		removeTriggerPressListener?.();
		removeTriggerPressListener = undefined;
	};

	const setOpen: MenuRootContextValue["setOpen"] = (nextOpen, options) => {
		cancelHoverTimers();
		if (!nextOpen && !parent) cancelTriggerPress();
		if ((nextOpen && disabled()) || nextOpen === open()) return;
		if (nextOpen && options.focus !== undefined) setInitialFocus(options.focus);
		setRestoreFocus(!nextOpen && options.restoreFocus);
		if (!nextOpen) openSubmenu()?.setOpen(false, { restoreFocus: false });
		if (props.open === undefined) setUncontrolledOpen(nextOpen);
		props.onOpenChange?.(nextOpen);
	};

	const closeTree = (shouldRestoreFocus: boolean) => {
		if (parent) {
			parent.closeTree(shouldRestoreFocus);
			return;
		}
		setOpen(false, { restoreFocus: shouldRestoreFocus });
	};

	const closeSubmenu = (shouldRestoreFocus = false) => {
		openSubmenu()?.setOpen(false, { restoreFocus: shouldRestoreFocus });
	};

	const registerOpenSubmenu = (submenu: MenuRootContextValue) => {
		const current = openSubmenu();
		if (current && current !== submenu) {
			current.setOpen(false, { restoreFocus: false });
		}
		setOpenSubmenu(submenu);
	};

	const unregisterOpenSubmenu = (submenu: MenuRootContextValue) => {
		if (openSubmenu() === submenu) setOpenSubmenu(undefined);
	};

	const containsEvent = (event: Event) =>
		eventOccurredInside(event, triggerElement()) ||
		eventOccurredInside(event, positionerElement()) ||
		eventOccurredInside(event, popupElement()) ||
		eventOccurredInOverlayPortalDescendants(event, getOverlayPortalNode(portalElement()));

	const scheduleOpen = (focus: MenuInitialFocus) => {
		if (!parent || open()) return;
		if (closeTimer !== undefined) ownerWindow()?.clearTimeout(closeTimer);
		if (openTimer !== undefined) return;
		openTimer = ownerWindow()?.setTimeout(() => {
			openTimer = undefined;
			setOpen(true, { focus, restoreFocus: false });
		}, props.openDelay ?? 100);
	};

	const scheduleClose = () => {
		if (!parent) return;
		if (openTimer !== undefined) ownerWindow()?.clearTimeout(openTimer);
		openTimer = undefined;
		if (!open()) return;
		if (closeTimer !== undefined) return;
		closeTimer = ownerWindow()?.setTimeout(() => {
			closeTimer = undefined;
			setOpen(false, { restoreFocus: false });
		}, props.closeDelay ?? 200);
	};

	const focusItem = (target: MenuFocusTarget) => {
		const items = getNavigableMenuItems(popupElement());
		const item = target === "first" ? items[0] : items[items.length - 1];
		item?.focus({ preventScroll: true });
	};

	const beginTriggerPress = (event: MouseEvent, options: MenuTriggerPressOptions) => {
		if (parent) {
			parent.beginTriggerPress(event, options);
			return;
		}
		cancelTriggerPress();
		const ownerDocument =
			(event.currentTarget as Node | null)?.ownerDocument ?? triggerElement()?.ownerDocument;
		if (!ownerDocument) return;

		const session = {
			activationAllowed: options.activationDelay === 0,
			button: event.button,
			minimumMovement: options.minimumMovement,
			startX: event.clientX,
			startY: event.clientY,
		};
		triggerPressSession = session;
		if (options.activationDelay > 0) {
			triggerPressTimer = ownerDocument.defaultView?.setTimeout(() => {
				triggerPressTimer = undefined;
				if (triggerPressSession === session) session.activationAllowed = true;
			}, options.activationDelay);
		}

		const handleMouseUp = (mouseUpEvent: MouseEvent) => {
			const triggerRect = triggerElement()?.getBoundingClientRect();
			const releasedOverTrigger =
				triggerRect !== undefined &&
				mouseUpEvent.clientX >= triggerRect.left &&
				mouseUpEvent.clientX <= triggerRect.right &&
				mouseUpEvent.clientY >= triggerRect.top &&
				mouseUpEvent.clientY <= triggerRect.bottom;
			const releasedInside = releasedOverTrigger || containsEvent(mouseUpEvent);
			cancelTriggerPress();
			if (!releasedInside) closeTree(false);
		};
		ownerDocument.addEventListener("mouseup", handleMouseUp, { once: true });
		removeTriggerPressListener = () => ownerDocument.removeEventListener("mouseup", handleMouseUp);
	};

	const activateItemOnMouseUp = (event: MouseEvent, item: HTMLElement) => {
		if (parent) {
			parent.activateItemOnMouseUp(event, item);
			return;
		}
		const session = triggerPressSession;
		if (!session?.activationAllowed || event.button !== session.button) return;
		if (
			session.minimumMovement > 0 &&
			Math.hypot(event.clientX - session.startX, event.clientY - session.startY) <=
				session.minimumMovement
		) {
			return;
		}
		const EventConstructor = item.ownerDocument.defaultView?.PointerEvent ?? PointerEvent;
		item.dispatchEvent(
			new EventConstructor("click", {
				altKey: event.altKey,
				bubbles: true,
				button: 0,
				cancelable: true,
				clientX: event.clientX,
				clientY: event.clientY,
				composed: true,
				ctrlKey: event.ctrlKey,
				detail: 1,
				metaKey: event.metaKey,
				shiftKey: event.shiftKey,
			}),
		);
	};

	context = {
		open,
		present: transition.present,
		transitionStatus: transition.status,
		disabled,
		loopFocus,
		activeItem,
		setActiveItem,
		pointerNavigation,
		setPointerNavigation,
		restoreFocus,
		initialFocus,
		kind,
		isSubmenu: parent !== undefined,
		parent,
		setOpen,
		closeTree,
		closeSubmenu,
		registerOpenSubmenu,
		unregisterOpenSubmenu,
		containsEvent,
		scheduleOpen,
		scheduleClose,
		cancelHoverTimers,
		cancelTreeHoverTimers,
		popupId,
		triggerId,
		anchorElement,
		setAnchorElement,
		triggerElement,
		setTriggerElement,
		returnFocusElement,
		setReturnFocusElement,
		positionerElement,
		setPositionerElement,
		internalBackdropElement,
		setInternalBackdropElement,
		portalElement,
		setPortalElement,
		popupElement,
		setPopupElement,
		focusItem,
		beginTriggerPress,
		activateItemOnMouseUp,
	};

	createEffect(() => {
		if (open()) setRestoreFocus(true);
		else {
			setActiveItem(null);
			setPointerNavigation(true);
		}
	});

	createEffect(() => {
		if (!parent) return;
		if (open()) {
			parent.registerOpenSubmenu(context);
		} else {
			parent.unregisterOpenSubmenu(context);
		}
	});

	createDismissableLayer({
		enabled: open,
		ownerDocument: () =>
			triggerElement()?.ownerDocument ??
			popupElement()?.ownerDocument ??
			(typeof document === "undefined" ? undefined : document),
		contains: containsEvent,
		onDismiss: (reason, event) => {
			if (reason === "escape-key") {
				setOpen(false, { restoreFocus: true });
				return;
			}
			if (parent?.containsEvent(event)) {
				setOpen(false, { restoreFocus: false });
				return;
			}
			closeTree(false);
		},
		outsidePress: {
			behavior: () => "sloppy",
			isEligible:
				kind === "context-menu"
					? (event) =>
							(event.isPrimary || event.pointerType === "") &&
							(event.button === 0 || event.button === 2)
					: undefined,
		},
		scope: () => overlayScope,
	});

	createModalIsolation({
		active: () => open() && parent === undefined && kind === "context-menu",
		container: portalElement,
		scope: () => overlayScope,
	});

	createScrollLock({
		active: () => open() && parent === undefined && portalElement() !== undefined,
		target: () => overlayScope?.scrollLockTarget() ?? portalElement()?.ownerDocument.body,
	});

	onCleanup(() => {
		cancelHoverTimers();
		if (!parent) cancelTriggerPress();
	});

	return <MenuRootContext.Provider value={context}>{props.children}</MenuRootContext.Provider>;
}

/** Groups all parts of a menu without rendering an element. */
export function MenuRoot(props: MenuRootProps): JSX.Element {
	return createMenuRoot(props, undefined, "menu");
}

/** Internal policy seam used by ContextMenu.Root. */
export function MenuRootImpl(props: MenuRootProps & { kind: MenuRootKind }): JSX.Element {
	return createMenuRoot(props, undefined, props.kind);
}

/** Groups a submenu and connects it to the nearest parent menu. */
export function MenuSubmenuRoot(props: MenuSubmenuRootProps): JSX.Element {
	const parent = useMenuRootContext();
	return createMenuRoot(props, parent, parent.kind);
}

export namespace MenuRoot {
	export type Props = MenuRootProps;
}

export namespace MenuSubmenuRoot {
	export type Props = MenuSubmenuRootProps;
}
