import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

export interface WindowBarMaximizeProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarMaximize(props: WindowBarMaximizeProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <button class={clsx(classes.revone_captionbar_mouse_maximize, local.class)} {...others} />;
}

export namespace WindowBarMaximize {
	export type Props = WindowBarMaximizeProps;
}
