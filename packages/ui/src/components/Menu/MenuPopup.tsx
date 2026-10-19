import clsx from "clsx";
import { splitProps } from "solid-js";
import { Menu as PrimitiveMenu } from "../../primitives/Menu";
import classes from "./index.module.scss";

export function MenuPopup(props: MenuPopup.Props) {
	const [local, others] = splitProps(props, ["class"]);
	return <PrimitiveMenu.Popup {...others} class={clsx(classes.popup, local.class)} />;
}

export namespace MenuPopup {
	export type Props = PrimitiveMenu.Popup.Props;
}
