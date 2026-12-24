import clsx from "clsx";
import type { JSX } from "solid-js";
import { WindowViewport as WindowViewportPrimitive } from "../../primitives/Window/WindowViewport.tsx";
import classes from "../Window/index.module.scss";

export interface WindowViewportProps extends WindowViewportPrimitive.Props {}

export function WindowViewport(props: WindowViewportProps): JSX.Element {
	return <WindowViewportPrimitive {...props} class={clsx(classes.viewport, props.class)} />;
}

export namespace WindowViewport {
	export type Props = WindowViewportProps;
}
