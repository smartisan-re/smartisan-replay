import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface ButtonTabGroupRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function ButtonTabGroupRoot(props: ButtonTabGroupRootProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.root, local.class)} role="tablist" {...others} />;
}
