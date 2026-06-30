import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppLayoutMainContentProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AppLayoutMainContent(props: AppLayoutMainContentProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.fl_base_content, local.class)} {...others} />;
}
