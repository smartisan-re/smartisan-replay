import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import resourceClasses from "../resource.module.scss";

export interface WindowBarTitleProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function WindowBarTitle(props: WindowBarTitleProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<div class={clsx(resourceClasses.revone_captionbar_mouse_title, local.class)} {...others} />
	);
}

export namespace WindowBarTitle {
	export type Props = WindowBarTitleProps;
}
