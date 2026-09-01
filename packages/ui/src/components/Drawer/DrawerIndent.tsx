import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { Drawer as PrimitiveDrawer } from "../../primitives/Drawer/index.ts";
import classes from "./index.module.scss";

export interface DrawerIndentProps extends PrimitiveDrawer.Indent.Props {}

/** Wraps app content and applies the styled drawer background indentation effect. */
export function DrawerIndent(props: DrawerIndentProps): JSX.Element {
	const [local, others] = splitProps(props, ["class"]);

	return <PrimitiveDrawer.Indent {...others} class={clsx(classes.indent, local.class)} />;
}

export namespace DrawerIndent {
	export type Props = DrawerIndentProps;
}
