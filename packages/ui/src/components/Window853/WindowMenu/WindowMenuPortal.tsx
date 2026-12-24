import clsx from "clsx";
import { splitProps } from "solid-js";
import { Menu } from "../../../primitives/Menu";
import classes from "../index.module.scss";

export function WindowMenuPortal(props: WindowMenuPortal.Props) {
	const [local, others] = splitProps(props, ["class"]);
	return <Menu.Portal {...others} class={clsx(classes.moreMenuPortal, local.class)} />;
}

export namespace WindowMenuPortal {
	export type Props = Menu.Portal.Props;
}
