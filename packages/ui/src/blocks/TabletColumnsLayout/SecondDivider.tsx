import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface SecondDividerProps extends JSX.HTMLAttributes<HTMLHRElement> {}

export function SecondDivider(props: SecondDividerProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <hr class={clsx(classes.second_divider, local.class)} {...others} />;
}
