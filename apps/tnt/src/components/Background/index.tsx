import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface BackgroundProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export default function Background(props: BackgroundProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(classes.root, local.class)} {...others} />;
}
