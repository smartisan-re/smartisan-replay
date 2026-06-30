import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface SearchBarRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function SearchBarRoot(props: SearchBarRootProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.root, local.class)} {...others} />;
}
