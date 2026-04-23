import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

export interface WindowContentProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function WindowContent(props: WindowContentProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.content, local.class)} {...others} />;
}

export namespace WindowContent {
	export type Props = WindowContentProps;
}
