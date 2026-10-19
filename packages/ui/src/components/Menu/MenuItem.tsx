import clsx from "clsx";
import { splitProps } from "solid-js";
import { Menu as PrimitiveMenu } from "../../primitives/Menu";
import classes from "./index.module.scss";

export function MenuItem(props: MenuItem.Props) {
	const [local, others] = splitProps(props, ["class"]);
	return <PrimitiveMenu.Item {...others} class={clsx(classes.item, local.class)} />;
}

export namespace MenuItem {
	export type Props = PrimitiveMenu.Item.Props;
}
