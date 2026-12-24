import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { usePopoverRootContext } from "./PopoverRootContext.tsx";

export interface PopoverTriggerProps extends useRender.ComponentProps<"button"> {}

/**
 * A button that opens and closes the popover.
 */
export function PopoverTrigger(props: PopoverTriggerProps): JSX.Element {
	const context = usePopoverRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"disabled",
		"onClick",
	]);

	let triggerElement: HTMLElement | undefined;
	onCleanup(() => {
		if (context.triggerElement() === triggerElement) context.setTriggerElement(undefined);
	});

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (local.disabled) return;
		if (callHandler(event, local.onClick)) return;
		context.setOpen(!context.open(), {
			restoreFocus: true,
		});
	};

	const element = useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLButtonElement) => {
			triggerElement = element;
			context.setTriggerElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get disabled() {
				return local.disabled;
			},
			onClick: handleClick,
			get ["aria-controls"]() {
				return context.popupId;
			},
			get ["aria-expanded"]() {
				return context.open();
			},
			get ["aria-haspopup"]() {
				return "dialog" as const;
			},
		}),
	});

	return <>{element()}</>;
}

export namespace PopoverTrigger {
	export type Props = PopoverTriggerProps;
}
