import clsx from "clsx";
import type { JSX } from "solid-js";
import { WindowPositioner as WindowPositionerPrimitive } from "../../primitives/Window/WindowPositioner.tsx";
import classes from "./index.module.scss";

export interface WindowPositionerProps extends WindowPositionerPrimitive.Props {}

export function WindowPositioner(props: WindowPositionerProps): JSX.Element {
	return <WindowPositionerPrimitive {...props} class={clsx(classes.positioner, props.class)} />;
}

export namespace WindowPositioner {
	export type Props = WindowPositionerProps;
}
