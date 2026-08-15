import { mergeRefs } from "@solid-primitives/refs";
import { createSignal, type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { createFocusScope } from "../internal/focus/createFocusScope.ts";
import {
	getOverlayPortalDescendants,
	useOverlayPortalNode,
	useOverlayPortalScope,
} from "../internal/overlay/OverlayPortalContext.tsx";
import { getOpenTransitionStateProps } from "../internal/transition/getOpenTransitionStateProps.ts";
import { useDialogRootContext } from "./DialogRootContext.tsx";

export interface DialogPopupProps extends useRender.ComponentProps<"div"> {}

/** The accessible container for the dialog contents. */
export function DialogPopup(props: DialogPopupProps): JSX.Element {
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
		"hidden",
		"data-open",
		"data-closed",
		"data-starting-style",
		"data-ending-style",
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
		returnFocus: () => (context.restoreFocus() ? context.triggerElement() : false),
		scope: () => overlayScope,
	});

	onCleanup(() => {
		const element = popupElement();
		if (context.popupElement() === element) context.setPopupElement(undefined);
	});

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
			},
		),
	});

	return <>{element()}</>;
}

export namespace DialogPopup {
	export type Props = DialogPopupProps;
}
