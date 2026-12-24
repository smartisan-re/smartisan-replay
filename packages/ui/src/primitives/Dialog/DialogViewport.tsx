import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { getOpenTransitionStateProps } from "../internal/transition/getOpenTransitionStateProps.ts";
import { useDialogRootContext } from "./DialogRootContext.tsx";

export interface DialogViewportProps extends useRender.ComponentProps<"div"> {}

/** A layout container for positioning and scrolling the dialog popup. */
export function DialogViewport(props: DialogViewportProps): JSX.Element {
	const context = useDialogRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"style",
		"hidden",
		"data-open",
		"data-closed",
		"data-starting-style",
		"data-ending-style",
	]);
	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: mergeProps(
			others,
			{
				role: "presentation" as const,
				get style(): JSX.CSSProperties | string | undefined {
					if (context.open()) return local.style;
					if (typeof local.style === "string") {
						return `${local.style};pointer-events:none`;
					}
					return { ...local.style, "pointer-events": "none" };
				},
			},
			getOpenTransitionStateProps({
				open: context.open,
				present: context.present,
				status: context.transitionStatus,
			}),
		),
	});

	return <>{element()}</>;
}

export namespace DialogViewport {
	export type Props = DialogViewportProps;
}
