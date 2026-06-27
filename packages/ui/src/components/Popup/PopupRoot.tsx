import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface PopupRootProps extends JSX.HTMLAttributes<HTMLDivElement> {
	variant?: "default" | "red" | "orange" | "green" | "purple" | "share" | "time";
	side?: "block-top" | "inline-end";
}

export function PopupRoot(props: PopupRootProps) {
	const [local, others] = splitProps(props, ["variant", "side", "class"]);

	return (
		<div
			{...{
				"data-variant": local.variant,
				"data-side": local.side,
			}}
			class={clsx(classes.root, local.class)}
			{...others}
		/>
	);
}
