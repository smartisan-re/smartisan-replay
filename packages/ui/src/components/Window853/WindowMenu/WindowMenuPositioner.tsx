import clsx from "clsx";
import { splitProps } from "solid-js";
import { Menu } from "../../../primitives/Menu";
import classes from "../index.module.scss";

export function WindowMenuPositioner(props: WindowMenuPositioner.Props) {
	const [local, others] = splitProps(props, ["class"]);
	return <Menu.Positioner {...others} class={clsx(classes.moreMenuPositioner, local.class)} />;
}

export namespace WindowMenuPositioner {
	export type Props = Menu.Positioner.Props;
}
