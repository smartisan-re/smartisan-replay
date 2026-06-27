import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface ThirdColumnProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function ThirdColumn(props: ThirdColumnProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.third_column, local.class)} {...others} />;
}
