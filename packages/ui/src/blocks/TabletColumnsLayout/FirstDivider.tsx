import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface FirstDividerProps extends JSX.HTMLAttributes<HTMLHRElement> {}

export function FirstDivider(props: FirstDividerProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <hr class={clsx(classes.first_divider, local.class)} {...others} />;
}
