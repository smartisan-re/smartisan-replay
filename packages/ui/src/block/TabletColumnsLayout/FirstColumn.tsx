import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface FirstColumnProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function FirstColumn(props: FirstColumnProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.first_column, local.class)} {...others} />;
}
