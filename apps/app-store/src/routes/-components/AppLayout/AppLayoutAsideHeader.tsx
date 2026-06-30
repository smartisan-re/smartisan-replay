import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppLayoutAsideHeaderProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AppLayoutAsideHeader(props: AppLayoutAsideHeaderProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.search_bar, local.class)} {...others} />;
}
