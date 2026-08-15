import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { usePopoverPositionerContext } from "./PopoverPositionerContext.tsx";

export type PopoverArrowProps = Omit<useRender.ComponentProps<"div">, "style"> & {
	style?: JSX.CSSProperties;
};

/**
 * An optional arrow positioned against the trigger.
 */
export function PopoverArrow(props: PopoverArrowProps): JSX.Element {
	const context = usePopoverPositionerContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"style",
		"data-side",
		"data-align",
	]);

	let arrowElement: HTMLElement | undefined;
	onCleanup(() => {
		if (context.arrowElement() === arrowElement) context.setArrowElement(undefined);
	});

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			arrowElement = element;
			context.setArrowElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			"aria-hidden": true,
			get ["data-side"]() {
				return context.side();
			},
			get ["data-align"]() {
				return context.align();
			},
			get style(): JSX.CSSProperties {
				return {
					...local.style,
					...context.arrowStyle(),
				};
			},
		}),
	});

	return <>{element()}</>;
}

export namespace PopoverArrow {
	export type Props = PopoverArrowProps;
}
