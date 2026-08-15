import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useDialogRootContext } from "./DialogRootContext.tsx";

export interface DialogCloseProps extends useRender.ComponentProps<"button"> {}

/** A button that closes the dialog. */
export function DialogClose(props: DialogCloseProps): JSX.Element {
	const context = useDialogRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"disabled",
		"onClick",
	]);

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (local.disabled || callHandler(event, local.onClick)) return;
		context.setOpen(false, { restoreFocus: true });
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

export namespace DialogClose {
	export type Props = DialogCloseProps;
}
