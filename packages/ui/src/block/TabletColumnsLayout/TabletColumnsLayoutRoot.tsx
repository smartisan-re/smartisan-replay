import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface TabletColumnsLayoutRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function TabletColumnsLayoutRoot(props: TabletColumnsLayoutRootProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.root, local.class)} {...others} />;
}
