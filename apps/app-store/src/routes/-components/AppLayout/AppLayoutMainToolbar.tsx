import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppLayoutMainToolbarProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AppLayoutMainToolbar(props: AppLayoutMainToolbarProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.fl_base_header, local.class)} {...others} />;
}
