import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useWindowManagerContext } from "./WindowManagerContext.tsx";

export interface WindowExitFullscreenProps extends useRender.ComponentProps<"button"> {}

/** Exits the fullscreen window from desktop or system UI outside a Window.Root. */
export function WindowExitFullscreen(props: WindowExitFullscreenProps): JSX.Element {
	const manager = useWindowManagerContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"disabled",
		"hidden",
		"onClick",
	]);
	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (local.disabled || !manager.hasFullscreenWindow() || callHandler(event, local.onClick))
			return;
		manager.exitFullscreen();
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
				return local.disabled || !manager.hasFullscreenWindow();
			},
			get hidden() {
				return local.hidden ?? !manager.hasFullscreenWindow();
			},
			"data-window-exit-fullscreen": "",
			onClick: handleClick,
		}),
	});
	return <>{element()}</>;
}

export namespace WindowExitFullscreen {
	export type Props = WindowExitFullscreenProps;
}
