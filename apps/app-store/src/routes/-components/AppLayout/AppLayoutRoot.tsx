import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppLayoutRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AppLayoutRoot(props: AppLayoutRootProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.cl_main, local.class)} {...others} />;
}
