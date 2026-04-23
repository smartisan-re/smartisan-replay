import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

export interface WindowBarMinimizeProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarMinimize(props: WindowBarMinimizeProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <button class={clsx(classes.revone_captionbar_mouse_minimize, local.class)} {...others} />;
}

export namespace WindowBarMinimize {
	export type Props = WindowBarMinimizeProps;
}
