import type { JSX } from "solid-js";
import classes from "./index.module.scss";

export interface AlertDialogBodyProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AlertDialogBody(props: AlertDialogBodyProps) {
	return <div class={classes.body} {...props} />;
}
