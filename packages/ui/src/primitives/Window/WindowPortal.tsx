import { type JSX, Show } from "solid-js";
import { Portal } from "solid-js/web";
import { useOptionalWindowManagerContext } from "./WindowManagerContext.tsx";
import { useOptionalWindowMountScopeContext } from "./WindowMountScopeContext.tsx";

export interface WindowPortalProps {
	children?: JSX.Element;
}

/** Moves a window into the configured desktop container. */
export function WindowPortal(props: WindowPortalProps): JSX.Element {
	const mountScope = useOptionalWindowMountScopeContext();
	const manager = useOptionalWindowManagerContext();
	if (!mountScope && !manager) {
		throw new Error("Window.Portal must be used within Window.MountScope or Window.Manager");
	}
	const mount = () => mountScope?.container ?? manager?.stageElement();
	return (
		<Show when={mount()}>
			{(container) => <Portal mount={container()}>{props.children}</Portal>}
		</Show>
	);
}

export namespace WindowPortal {
	export type Props = WindowPortalProps;
}
