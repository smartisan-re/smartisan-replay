import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { Drawer as PrimitiveDrawer } from "../../primitives/Drawer/index.ts";
import classes from "./index.module.scss";

export interface DrawerIndentBackgroundProps extends PrimitiveDrawer.IndentBackground.Props {}

/** Renders the background revealed by the styled drawer indentation effect. */
export function DrawerIndentBackground(props: DrawerIndentBackgroundProps): JSX.Element {
	const [local, others] = splitProps(props, ["class"]);

	return (
		<PrimitiveDrawer.IndentBackground
			{...others}
			class={clsx(classes.indent_background, local.class)}
		/>
	);
}

export namespace DrawerIndentBackground {
	export type Props = DrawerIndentBackgroundProps;
}
