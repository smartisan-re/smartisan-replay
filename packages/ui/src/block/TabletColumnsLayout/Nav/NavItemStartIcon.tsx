import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

interface NavItemStartIconContent extends JSX.HTMLAttributes<HTMLDivElement> {}

export function NavItemStartIcon(props: NavItemStartIconContent) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.left_icon, local.class)} {...others} />;
}
