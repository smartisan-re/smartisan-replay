import type { JSX } from "solid-js";
import classes from "./index.module.scss";

export interface AlertDialogRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AlertDialogRoot(props: AlertDialogRootProps) {
	return <div class={classes.root} {...props} />;
}
