import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface TitleBarRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function TitleBarRoot(props: TitleBarRootProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <div class={clsx(classes.root, local.class)} {...others} />;
}
