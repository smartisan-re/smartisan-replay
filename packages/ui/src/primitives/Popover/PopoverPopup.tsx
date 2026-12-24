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
import { usePopoverPositionerContext } from "./PopoverPositionerContext.tsx";
import { usePopoverRootContext } from "./PopoverRootContext.tsx";

export interface PopoverPopupProps extends useRender.ComponentProps<"div"> {}

/**
 * The accessible container for the popover contents.
 */
export function PopoverPopup(props: PopoverPopupProps): JSX.Element {
	const context = usePopoverRootContext();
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
		"data-side",
		"data-align",
	]);

	const [popupElement, setPopupElement] = createSignal<HTMLElement>();
	const overlayScope = useOverlayPortalScope();
	const portalNode = useOverlayPortalNode();
	const positionerContext = usePopoverPositionerContext();

	createFocusScope({
		active: context.present,
		initialFocusActive: context.open,
		container: popupElement,
		branches: () => getOverlayPortalDescendants(portalNode),
		trapped: () => false,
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
				get ["data-side"]() {
					return positionerContext.side();
				},
				get ["data-align"]() {
					return positionerContext.align();
				},
				get id() {
					return local.id ?? context.popupId;
				},
				get role() {
					return local.role ?? "dialog";
				},
				get tabIndex() {
					return local.tabIndex ?? -1;
				},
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

export namespace PopoverPopup {
	export type Props = PopoverPopupProps;
}
