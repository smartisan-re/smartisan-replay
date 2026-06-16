import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

interface NavItemContent extends JSX.HTMLAttributes<HTMLDivElement> {}

export function NavItemContent(props: NavItemContent) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.content, local.class)} {...others} />;
}
