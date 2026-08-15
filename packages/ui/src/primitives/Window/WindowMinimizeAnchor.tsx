import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useWindowManagerContext } from "./WindowManagerContext.tsx";

export interface WindowMinimizeAnchorProps extends useRender.ComponentProps<"button"> {
	/** The managed window whose minimize target and restore trigger this element represents. */
	for: string;
}

/** Registers a minimize target and restores/activates that window when pressed. */
export function WindowMinimizeAnchor(props: WindowMinimizeAnchorProps): JSX.Element {
	const manager = useWindowManagerContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"for",
		"disabled",
		"onClick",
	]);
	let unregister: (() => void) | undefined;
	onCleanup(() => unregister?.());

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (local.disabled || callHandler(event, local.onClick)) return;
		manager.restoreWindow(local.for);
	};
	const element = useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLButtonElement) => {
			unregister?.();
			unregister = manager.registerMinimizeAnchor(local.for, element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get disabled() {
				return local.disabled;
			},
			get ["data-window-active"]() {
				return manager.isWindowActive(local.for) ? "" : undefined;
			},
			onClick: handleClick,
		}),
	});
	return <>{element()}</>;
}

export namespace WindowMinimizeAnchor {
	export type Props = WindowMinimizeAnchorProps;
}
