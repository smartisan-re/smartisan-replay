import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import resourceClasses from "../resource.module.scss";

export interface WindowBarSeparatorProps extends JSX.HTMLAttributes<HTMLHRElement> {}

export function WindowBarSeparator(props: WindowBarSeparatorProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<hr class={clsx(resourceClasses.revone_captionbar_mouse_split, local.class)} {...others} />
	);
}

export namespace WindowBarSeparator {
	export type Props = WindowBarSeparatorProps;
}
