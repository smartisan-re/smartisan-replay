import type { JSX } from "solid-js";
import classes from "./index.module.scss";

export interface AlertDialogHeaderProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AlertDialogHeader(props: AlertDialogHeaderProps) {
	return <div class={classes.header}>header</div>;
}
