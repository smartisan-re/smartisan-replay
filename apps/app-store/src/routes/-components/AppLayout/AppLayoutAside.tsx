import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppLayoutAsideProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function AppLayoutAside(props: AppLayoutAsideProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.recycler_view_nav, local.class)} {...others} />;
}
