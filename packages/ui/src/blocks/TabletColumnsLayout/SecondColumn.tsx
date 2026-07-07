import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface SecondColumnProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function SecondColumn(props: SecondColumnProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.second_column, local.class)} {...others} />;
}
