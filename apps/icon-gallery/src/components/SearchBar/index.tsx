import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface SearchBarProps extends JSX.HTMLAttributes<HTMLInputElement> {}

export default function SearchBar(props: SearchBarProps) {
	const [local, others] = splitProps(props, ["class"]);

	return (
		<div class={classes.root}>
			<input
				type="search"
				placeholder="搜索"
				// disabled
				class={clsx(classes.search_bar_edit_text, local.class)}
				{...others}
			/>
			<div class={classes.search_bar_left_icon} />
			<div class={classes.drawable__search_bar_edit_bg_selector} />
		</div>
	);
}
