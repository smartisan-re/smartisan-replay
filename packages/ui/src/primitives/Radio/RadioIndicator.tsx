import { mergeRefs } from "@solid-primitives/refs";
import { createSignal, type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { createOpenTransition } from "../internal/transition/createOpenTransition.ts";
import { useRadioRootContext } from "./RadioRootContext.tsx";

export interface RadioIndicatorProps extends useRender.ComponentProps<"span"> {
	/** Whether to keep the element mounted while the radio is unchecked. @default false */
	keepMounted?: boolean;
}

/** Indicates whether the nearest radio button is selected. */
export function RadioIndicator(props: RadioIndicatorProps): JSX.Element {
	const context = useRadioRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"keepMounted",
		"data-checked",
		"data-unchecked",
		"data-disabled",
		"data-readonly",
		"data-required",
		"data-starting-style",
		"data-ending-style",
	]);
	const [indicatorElement, setIndicatorElement] = createSignal<HTMLElement>();
	const transition = createOpenTransition({
		open: context.checked,
		anchor: indicatorElement,
	});

	const element = useRender({
		get render() {
			return local.render ?? "span";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLSpanElement) => setIndicatorElement(element), local.ref),
		get children() {
			return local.children;
		},
		enabled: () => !!local.keepMounted || transition.present(),
		props: mergeProps(others, {
			get ["data-checked"]() {
				return context.checked() ? "" : undefined;
			},
			get ["data-unchecked"]() {
				return context.checked() ? undefined : "";
			},
			get ["data-disabled"]() {
				return context.disabled() ? "" : undefined;
			},
			get ["data-readonly"]() {
				return context.readOnly() ? "" : undefined;
			},
			get ["data-required"]() {
				return context.required() ? "" : undefined;
			},
			get ["data-starting-style"]() {
				return transition.status() === "starting" ? "" : undefined;
			},
			get ["data-ending-style"]() {
				return transition.status() === "ending" ? "" : undefined;
			},
		}),
	});

	return <>{element()}</>;
}

export namespace RadioIndicator {
	export type Props = RadioIndicatorProps;
}
