import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import styles from "./index.module.scss";

interface DesktopStatusBarProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export default function DesktopStatusBar(props: DesktopStatusBarProps) {
	const [local, others] = splitProps(props, ["class"]);

	return <div class={clsx(styles.root, local.class)} {...others}></div>;
}
