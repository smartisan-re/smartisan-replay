import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppLayoutMainProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AppLayoutMain(props: AppLayoutMainProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.fl_container, local.class)} {...others} />;
}
