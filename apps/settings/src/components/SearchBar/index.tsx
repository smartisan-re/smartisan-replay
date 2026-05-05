import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface SearchBarProps extends JSX.HTMLAttributes<HTMLInputElement> {}

export default function SearchBar(props: SearchBarProps) {
	const [local, others] = splitProps(props, ["class"]);

	return (
		<input type="search" placeholder="搜索" class={clsx(classes.root, local.class)} {...others} />
	);
}
