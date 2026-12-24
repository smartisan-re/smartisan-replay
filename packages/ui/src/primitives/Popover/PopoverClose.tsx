import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { usePopoverRootContext } from "./PopoverRootContext.tsx";

export interface PopoverCloseProps extends useRender.ComponentProps<"button"> {}

/**
 * A button that closes the popover.
 */
export function PopoverClose(props: PopoverCloseProps): JSX.Element {
	const context = usePopoverRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"disabled",
		"onClick",
	]);

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (local.disabled) return;
		if (callHandler(event, local.onClick)) return;
		context.setOpen(false, {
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
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get disabled() {
				return local.disabled;
			},
			onClick: handleClick,
		}),
	});

	return <>{element()}</>;
}

export namespace PopoverClose {
	export type Props = PopoverCloseProps;
}
