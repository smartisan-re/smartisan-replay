import { createEffect, createMemo, createSignal, createUniqueId, type JSX } from "solid-js";
import { createDismissableLayer } from "../internal/overlay/createDismissableLayer.ts";
import { eventOccurredInside } from "../internal/overlay/eventOccurredInside.ts";
import {
	eventOccurredInOverlayPortalDescendants,
	getOverlayPortalNode,
} from "../internal/overlay/OverlayPortalContext.tsx";
import { useOverlayScopeContext } from "../internal/overlay/OverlayScopeContext.tsx";
import { createOpenTransition } from "../internal/transition/createOpenTransition.ts";
import { PopoverRootContext, type PopoverRootContextValue } from "./PopoverRootContext.tsx";

export interface PopoverRootProps {
	/**
	 * Whether the popover is initially open.
	 *
	 * Use when the popover is uncontrolled.
	 *
	 * @default false
	 */
	defaultOpen?: boolean;

	/**
	 * Whether the popover is open.
	 *
	 * Use together with `onOpenChange` to control the popover.
	 */
	open?: boolean;

	/**
	 * Called when an interaction requests that the open state changes.
	 */
	onOpenChange?: (open: boolean) => void;
	/** Called after the Popup's enter or exit transition completes. */
	onOpenChangeComplete?: (open: boolean) => void;

	children?: JSX.Element;
}

/**
 * Groups all parts of a popover without rendering an element.
 */
export function PopoverRoot(props: PopoverRootProps): JSX.Element {
	const overlayScope = useOverlayScopeContext();
	const [uncontrolledOpen, setUncontrolledOpen] = createSignal(props.defaultOpen ?? false);
	const [triggerElement, setTriggerElement] = createSignal<HTMLElement>();
	const [positionerElement, setPositionerElement] = createSignal<HTMLElement>();
	const [portalElement, setPortalElement] = createSignal<HTMLElement>();
	const [popupElement, setPopupElement] = createSignal<HTMLElement>();
	const [titleId, setTitleId] = createSignal<string>();
	const [descriptionId, setDescriptionId] = createSignal<string>();
	const [restoreFocus, setRestoreFocus] = createSignal(false);
	const open = createMemo(() => props.open ?? uncontrolledOpen());
	const popupId = `popover-${createUniqueId()}`;
	const transition = createOpenTransition({
		open,
		anchor: popupElement,
		onOpenChangeComplete: () => props.onOpenChangeComplete,
	});

	const setOpen: PopoverRootContextValue["setOpen"] = (nextOpen, options) => {
		if (nextOpen === open()) return;
		setRestoreFocus(!nextOpen && options.restoreFocus);
		if (props.open === undefined) setUncontrolledOpen(nextOpen);
		props.onOpenChange?.(nextOpen);
	};

	createEffect(() => {
		if (open()) setRestoreFocus(true);
	});

	createDismissableLayer({
		enabled: open,
		ownerDocument: () =>
			triggerElement()?.ownerDocument ??
			popupElement()?.ownerDocument ??
			(typeof document === "undefined" ? undefined : document),
		contains: (event) =>
			eventOccurredInside(event, triggerElement()) ||
			eventOccurredInside(event, positionerElement()) ||
			eventOccurredInside(event, popupElement()) ||
			eventOccurredInOverlayPortalDescendants(event, getOverlayPortalNode(portalElement())),
		onDismiss: (reason) => {
			setOpen(false, {
				restoreFocus: reason === "escape-key",
			});
		},
		outsidePress: {
			behavior: () => "sloppy",
		},
		scope: () => overlayScope,
	});

	const context: PopoverRootContextValue = {
		open,
		present: transition.present,
		transitionStatus: transition.status,
		restoreFocus,
		setOpen,
		popupId,
		triggerElement,
		setTriggerElement,
		positionerElement,
		setPositionerElement,
		portalElement,
		setPortalElement,
		popupElement,
		setPopupElement,
		titleId,
		setTitleId,
		descriptionId,
		setDescriptionId,
	};

	return (
		<PopoverRootContext.Provider value={context}>{props.children}</PopoverRootContext.Provider>
	);
}

export namespace PopoverRoot {
	export type Props = PopoverRootProps;
}
