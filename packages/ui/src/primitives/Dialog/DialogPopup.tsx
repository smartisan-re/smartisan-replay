import { mergeRefs } from "@solid-primitives/refs";
import { type Accessor, createSignal, type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { createFocusScope } from "../internal/focus/createFocusScope.ts";
import {
	getOverlayPortalDescendants,
	useOverlayPortalNode,
	useOverlayPortalScope,
} from "../internal/overlay/OverlayPortalContext.tsx";
import { getOpenTransitionStateProps } from "../internal/transition/getOpenTransitionStateProps.ts";
import { useDialogRootContext } from "./DialogRootContext.tsx";

type DialogPopupFocusRef = Accessor<HTMLElement | null | undefined>;

const COMPOSITE_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"]);

export interface DialogPopupProps extends useRender.ComponentProps<"div"> {
	/** Element to focus when the popup opens. `false` disables initial focus. */
	initialFocus?: DialogPopupFocusRef | false;
	/** Element to focus after the popup closes. `false` disables focus restoration. */
	finalFocus?: DialogPopupFocusRef | false;
}

interface DialogPopupImplProps extends DialogPopupProps {
	defaultInitialFocus: "first-tabbable" | "popup";
}

/** The accessible container for the dialog contents. */
export function DialogPopup(props: DialogPopupProps): JSX.Element {
	return <DialogPopupImpl {...props} defaultInitialFocus="first-tabbable" />;
}

/** Shared implementation used by Dialog.Popup and Drawer.Popup. */
export function DialogPopupImpl(props: DialogPopupImplProps): JSX.Element {
	const context = useDialogRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"id",
		"role",
		"tabIndex",
		"aria-labelledby",
		"aria-describedby",
		"onKeyDown",
		"hidden",
		"data-open",
		"data-closed",
		"data-starting-style",
		"data-ending-style",
		"initialFocus",
		"finalFocus",
		"defaultInitialFocus",
	]);
	const [popupElement, setPopupElement] = createSignal<HTMLElement>();
	const overlayScope = useOverlayPortalScope();
	const portalNode = useOverlayPortalNode();

	createFocusScope({
		active: context.present,
		initialFocusActive: context.open,
		container: popupElement,
		branches: () => getOverlayPortalDescendants(portalNode),
		trapped: () => true,
		initialFocus: () => {
			if (local.initialFocus === false) return false;
			return (
				local.initialFocus?.() ??
				(local.defaultInitialFocus === "popup" ? popupElement() : undefined)
			);
		},
		returnFocus: () => {
			if (!context.restoreFocus() || local.finalFocus === false) return false;
			return local.finalFocus?.() ?? context.triggerElement();
		},
		forceReturnFocus: () => local.finalFocus !== undefined && local.finalFocus !== false,
		scope: () => overlayScope,
	});

	onCleanup(() => {
		const element = popupElement();
		if (context.popupElement() === element) context.setPopupElement(undefined);
	});

	const handleKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (event) => {
		if (callHandler(event, local.onKeyDown)) return;
		if (COMPOSITE_KEYS.has(event.key)) event.stopPropagation();
	};

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			setPopupElement(element);
			context.setPopupElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(
			others,
			getOpenTransitionStateProps({
				open: context.open,
				present: context.present,
				status: context.transitionStatus,
			}),
			{
				get id() {
					return local.id ?? context.popupId;
				},
				get role() {
					return local.role ?? context.role;
				},
				get tabIndex() {
					return local.tabIndex ?? -1;
				},
				"aria-modal": true,
				get ["aria-labelledby"]() {
					return local["aria-labelledby"] ?? context.titleId();
				},
				get ["aria-describedby"]() {
					return local["aria-describedby"] ?? context.descriptionId();
				},
				onKeyDown: handleKeyDown,
			},
		),
	});

	return <>{element()}</>;
}

export namespace DialogPopup {
	export type Props = DialogPopupProps;
}
