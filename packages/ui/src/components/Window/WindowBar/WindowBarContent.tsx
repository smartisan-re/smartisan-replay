import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";
import resourceClasses from "../resource.module.scss";

export interface WindowBarContentProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function WindowBarContent(props: WindowBarContentProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<div
			class={clsx(resourceClasses.revone_captionbar_mouse_layout, classes.barContent, local.class)}
			{...others}
		/>
	);
}

export namespace WindowBarContent {
	export type Props = WindowBarContentProps;
}
