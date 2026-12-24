import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { getOpenTransitionStateProps } from "../internal/transition/getOpenTransitionStateProps.ts";
import { useDialogRootContext } from "./DialogRootContext.tsx";

export interface DialogBackdropProps extends useRender.ComponentProps<"div"> {}

/** An overlay displayed beneath the dialog. */
export function DialogBackdrop(props: DialogBackdropProps): JSX.Element {
	const context = useDialogRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"hidden",
		"data-open",
		"data-closed",
		"data-starting-style",
		"data-ending-style",
	]);
	let backdropElement: HTMLElement | undefined;
	onCleanup(() => {
		if (context.backdropElement() === backdropElement) context.setBackdropElement(undefined);
	});
	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			backdropElement = element;
			context.setBackdropElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(
			others,
			{ "aria-hidden": true },
			getOpenTransitionStateProps({
				open: context.open,
				present: context.present,
				status: context.transitionStatus,
			}),
		),
	});

	return <>{element()}</>;
}

export namespace DialogBackdrop {
	export type Props = DialogBackdropProps;
}
