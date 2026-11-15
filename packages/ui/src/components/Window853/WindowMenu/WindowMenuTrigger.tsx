import clsx from "clsx";
import { splitProps } from "solid-js";
import { Menu } from "../../../primitives/Menu";
import classes from "../resource.module.scss";

export function WindowMenuTrigger(props: WindowMenuTrigger.Props) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<Menu.Trigger {...others} class={clsx(classes.revone_captionbar_mouse_more, local.class)} />
	);
}

export namespace WindowMenuTrigger {
	export type Props = Menu.Trigger.Props;
}
