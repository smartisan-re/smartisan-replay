import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

export interface WindowBarTitleProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function WindowBarTitle(props: WindowBarTitleProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.revone_captionbar_mouse_title, local.class)} {...others} />;
}

export namespace WindowBarTitle {
	export type Props = WindowBarTitleProps;
}
