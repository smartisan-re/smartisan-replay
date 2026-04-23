import type { JSX } from "solid-js";
import classes from "./index.module.scss";

export interface AlertDialogFooterButtonGroupProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AlertDialogFooterButtonGroup(props: AlertDialogFooterButtonGroupProps) {
	return <div class={classes.footerButtonGroup} {...props} />;
}
