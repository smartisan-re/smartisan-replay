import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { createWindowActivationExclusion } from "./createWindowActivationExclusion.ts";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowCloseProps extends useRender.ComponentProps<"button"> {}

/** A button that requests the owning window to close. */
export function WindowClose(props: WindowCloseProps): JSX.Element {
	const context = useWindowRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"disabled",
		"onClick",
	]);
	const ref = createWindowActivationExclusion(context, local.ref);
	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (local.disabled || callHandler(event, local.onClick)) return;
		context.setOpen(false);
	};
	const element = useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return local.class;
		},
		ref,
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

export namespace WindowClose {
	export type Props = WindowCloseProps;
}
