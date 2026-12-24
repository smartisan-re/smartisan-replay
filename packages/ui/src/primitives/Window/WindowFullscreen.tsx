import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowFullscreenProps extends useRender.ComponentProps<"button"> {}

/** A button that toggles application-fullscreen presentation within Window.Stage. */
export function WindowFullscreen(props: WindowFullscreenProps): JSX.Element {
	const context = useWindowRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"disabled",
		"onClick",
		"aria-pressed",
	]);
	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (local.disabled || callHandler(event, local.onClick)) return;
		context.setPresentation(context.presentation() === "fullscreen" ? "windowed" : "fullscreen");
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
			get ["aria-pressed"]() {
				return local["aria-pressed"] ?? context.presentation() === "fullscreen";
			},
			onClick: handleClick,
		}),
	});
	return <>{element()}</>;
}

export namespace WindowFullscreen {
	export type Props = WindowFullscreenProps;
}
