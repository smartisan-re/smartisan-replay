import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

export interface WindowBarMoreProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarMore(props: WindowBarMoreProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <button class={clsx(classes.revone_captionbar_mouse_more, local.class)} {...others} />;
}

export namespace WindowBarMore {
	export type Props = WindowBarMoreProps;
}
