import clsx from "clsx";
import type { JSX } from "solid-js";
import classes from "./index.module.scss";

export interface WindowContentProps extends JSX.HTMLAttributes<HTMLDivElement> {}

/** Shared layout container for the window body and its top layer. */
export function WindowContent(props: WindowContentProps): JSX.Element {
	return <div {...props} class={clsx(classes.content, props.class)} data-window-content="" />;
}

export namespace WindowContent {
	export type Props = WindowContentProps;
}
