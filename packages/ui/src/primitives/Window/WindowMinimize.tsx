import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { createWindowActivationExclusion } from "./createWindowActivationExclusion.ts";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowMinimizeProps extends useRender.ComponentProps<"button"> {}

/** A button that minimizes its owning window. */
export function WindowMinimize(props: WindowMinimizeProps): JSX.Element {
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
		if (
			local.disabled ||
			context.presentation() === "fullscreen" ||
			callHandler(event, local.onClick)
		)
			return;
		context.setVisibility("minimized");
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
				return local.disabled || context.presentation() === "fullscreen";
			},
			onClick: handleClick,
		}),
	});
	return <>{element()}</>;
}

export namespace WindowMinimize {
	export type Props = WindowMinimizeProps;
}
