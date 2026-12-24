import clsx from "clsx";
import type { JSX } from "solid-js";
import { WindowDragRegion as WindowDragRegionPrimitive } from "../../primitives/Window/WindowDragRegion.tsx";
import classes from "./index.module.scss";
import dragRegionClasses from "./WindowDragRegion.module.scss";

export interface WindowDragRegionProps extends WindowDragRegionPrimitive.Props {}

export function WindowDragRegion(props: WindowDragRegionProps): JSX.Element {
	return (
		<WindowDragRegionPrimitive
			{...props}
			class={clsx(classes.dragRegion, dragRegionClasses.dragRegion, props.class)}
		/>
	);
}

export namespace WindowDragRegion {
	export type Props = WindowDragRegionProps;
}
