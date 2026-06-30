import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index853.module.scss";

interface DockIconImageProps extends JSX.ImgHTMLAttributes<HTMLImageElement> {}

export function DockIconImage(props: DockIconImageProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <img alt="" class={clsx(classes.app_icon_layout, local.class)} {...others} />;
}
