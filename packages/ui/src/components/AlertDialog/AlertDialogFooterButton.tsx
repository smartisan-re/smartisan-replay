import type { JSX } from "solid-js";
import classes from "./index.module.scss";

export interface AlertDialogFooterButtonProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function AlertDialogFooterButton(props: AlertDialogFooterButtonProps) {
	return <button class={classes.footerButton} {...props} />;
}
