import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../Window/index.module.scss";
import resourceClasses from "./resource.module.scss";

export interface WindowContentProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function WindowContent(props: WindowContentProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<div
			class={clsx(resourceClasses.revone_captionview_content, classes.content, local.class)}
			{...others}
		/>
	);
}

export namespace WindowContent {
	export type Props = WindowContentProps;
}
