import { createEffect, createMemo, createSignal, createUniqueId, type JSX } from "solid-js";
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
import { DialogRootContext, type DialogRootContextValue } from "./DialogRootContext.tsx";

export interface DialogRootProps {
	/** Whether the dialog is initially open. @default false */
	defaultOpen?: boolean;
	/** Whether the dialog is currently open. */
	open?: boolean;
	/** Called when an interaction requests that the open state changes. */
	onOpenChange?: (open: boolean) => void;
	/** Called after the Popup's enter or exit transition completes. */
	onOpenChangeComplete?: (open: boolean) => void;
	children?: JSX.Element;
}

export interface DialogRootImplProps extends DialogRootProps {
	disablePointerDismissal: boolean;
	role: "alertdialog" | "dialog";
}

/** Shared implementation used by Dialog and AlertDialog. */
export function DialogRootImpl(props: DialogRootImplProps): JSX.Element {
	const overlayScope = useOverlayScopeContext();
	const [uncontrolledOpen, setUncontrolledOpen] = createSignal(props.defaultOpen ?? false);
	const [restoreFocus, setRestoreFocus] = createSignal(false);
	const [triggerElement, setTriggerElement] = createSignal<HTMLElement>();
	const [portalElement, setPortalElement] = createSignal<HTMLElement>();
	const [backdropElement, setBackdropElement] = createSignal<HTMLElement>();
	const [popupElement, setPopupElement] = createSignal<HTMLElement>();
	const [titleId, setTitleId] = createSignal<string>();
	const [descriptionId, setDescriptionId] = createSignal<string>();
	const open = createMemo(() => props.open ?? uncontrolledOpen());
	const popupId = `dialog-${createUniqueId()}`;
	const transition = createOpenTransition({
		open,
		anchor: popupElement,
		onOpenChangeComplete: () => props.onOpenChangeComplete,
	});

	const setOpen: DialogRootContextValue["setOpen"] = (nextOpen, options) => {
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
			eventOccurredInside(event, popupElement()) ||
			eventOccurredInOverlayPortalDescendants(event, getOverlayPortalNode(portalElement())),
		onDismiss: () => {
			setOpen(false, { restoreFocus: true });
		},
		outsidePress: props.disablePointerDismissal
			? undefined
			: {
					behavior: () => "intentional",
					shouldDismiss: (event) => eventOccurredInside(event, backdropElement()),
				},
		scope: () => overlayScope,
	});

	createModalIsolation({
		active: open,
		container: portalElement,
		scope: () => overlayScope,
	});
	createScrollLock({
		active: () => open() && portalElement() !== undefined,
		target: () => overlayScope?.scrollLockTarget() ?? portalElement()?.ownerDocument.body,
	});

	const context: DialogRootContextValue = {
		open,
		present: transition.present,
		transitionStatus: transition.status,
		restoreFocus,
		role: props.role,
		setOpen,
		popupId,
		triggerElement,
		setTriggerElement,
		portalElement,
		setPortalElement,
		backdropElement,
		setBackdropElement,
		popupElement,
		setPopupElement,
		titleId,
		setTitleId,
		descriptionId,
		setDescriptionId,
	};

	return <DialogRootContext.Provider value={context}>{props.children}</DialogRootContext.Provider>;
}

/** Groups all parts of a modal dialog without rendering an element. */
export function DialogRoot(props: DialogRootProps): JSX.Element {
	return <DialogRootImpl {...props} disablePointerDismissal={false} role="dialog" />;
}

export namespace DialogRoot {
	export type Props = DialogRootProps;
}
