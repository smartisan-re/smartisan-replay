import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface PopupArrawProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function PopupArraw(props: PopupArrawProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.arrow, local.class)} {...others} />;
}
