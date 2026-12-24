import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useDialogRootContext } from "./DialogRootContext.tsx";

export interface DialogTriggerProps extends useRender.ComponentProps<"button"> {}

/** A button that opens the dialog. */
export function DialogTrigger(props: DialogTriggerProps): JSX.Element {
	const context = useDialogRootContext();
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
		if (local.disabled || callHandler(event, local.onClick)) return;
		context.setOpen(!context.open(), { restoreFocus: true });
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
			"aria-haspopup": "dialog" as const,
		}),
	});

	return <>{element()}</>;
}

export namespace DialogTrigger {
	export type Props = DialogTriggerProps;
}
