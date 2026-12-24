import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface BottomBarRootProps extends JSX.HTMLAttributes<HTMLElement> {}

export function BottomBarRoot(props: BottomBarRootProps) {
	const [local, others] = splitProps(props, ["class", "children"]);

	return (
		<nav class={clsx(classes.root, local.class)} {...others}>
			<div class={classes.items}>{local.children}</div>
		</nav>
	);
}
