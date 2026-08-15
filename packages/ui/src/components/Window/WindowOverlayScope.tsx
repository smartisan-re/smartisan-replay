import clsx from "clsx";
import type { JSX } from "solid-js";
import { WindowOverlayScope as WindowOverlayScopePrimitive } from "../../primitives/Window/WindowOverlayScope.tsx";
import classes from "./index.module.scss";

export interface WindowOverlayScopeProps extends WindowOverlayScopePrimitive.Props {}

export function WindowOverlayScope(props: WindowOverlayScopeProps): JSX.Element {
	return <WindowOverlayScopePrimitive {...props} class={clsx(classes.overlayScope, props.class)} />;
}

export namespace WindowOverlayScope {
	export type Props = WindowOverlayScopeProps;
}
