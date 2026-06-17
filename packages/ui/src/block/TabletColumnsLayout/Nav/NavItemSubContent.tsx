import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

interface NavItemSubContent extends JSX.HTMLAttributes<HTMLDivElement> {}

export function NavItemSubContent(props: NavItemSubContent) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.sub_content, local.class)} {...others} />;
}
