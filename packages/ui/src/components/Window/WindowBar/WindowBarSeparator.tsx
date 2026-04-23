import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

export interface WindowBarSeparatorProps extends JSX.HTMLAttributes<HTMLHRElement> {}

export function WindowBarSeparator(props: WindowBarSeparatorProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <hr class={clsx(classes.revone_captionbar_mouse_split, local.class)} {...others} />;
}

export namespace WindowBarSeparator {
	export type Props = WindowBarSeparatorProps;
}
