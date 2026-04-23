import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

export interface WindowBarRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function WindowBarRoot(props: WindowBarRootProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.revone_captionbar_mouse_layout, local.class)} {...others} />;
}

export namespace WindowBarRoot {
	export type Props = WindowBarRootProps;
}
