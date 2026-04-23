import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

export interface WindowBarReturnProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarReturn(props: WindowBarReturnProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <button class={clsx(classes.revone_captionbar_mouse_return, local.class)} {...others} />;
}

export namespace WindowBarReturn {
	export type Props = WindowBarReturnProps;
}
