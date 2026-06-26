import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface PopupContentProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function PopupContent(props: PopupContentProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.content, local.class)} {...others} />;
}
