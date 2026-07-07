import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

interface NavHeaderProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function NavHeader(props: NavHeaderProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.layout__nav_collapsible_header, local.class)} {...others} />;
}
