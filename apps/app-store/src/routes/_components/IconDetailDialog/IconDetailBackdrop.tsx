import { Dialog } from "@sos/ui/primitive";
import clsx from "clsx";
import { splitProps } from "solid-js";
import classes from "./index.module.scss";

export function IconDetailBackdrop(props: Dialog.Backdrop.Props) {
	const [local, others] = splitProps(props, ["class"]);
	return <Dialog.Backdrop class={clsx(classes.backdrop, local.class)} {...others} />;
}
