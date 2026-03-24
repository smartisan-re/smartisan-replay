import clsx from "clsx";
import type { JSX } from "solid-js";
import classes from "./index.module.css";

export default function DrawableDockToolsLauncherDesktop({
	class: propClass,
	...props
}: JSX.HTMLAttributes<HTMLDivElement>) {
	return <div class={clsx(classes.root, propClass)} {...props} />;
}
