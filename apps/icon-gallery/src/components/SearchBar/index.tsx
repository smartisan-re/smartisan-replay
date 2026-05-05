import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface SearchBarProps extends JSX.HTMLAttributes<HTMLInputElement> {
	value: string;
	onValueChange: (value: string) => void;
}

export default function SearchBar(props: SearchBarProps) {
	const [local, others] = splitProps(props, ["value", "onValueChange", "class"]);

	return (
		<div class={classes.root}>
			<input
				type="search"
				placeholder="搜索"
				class={clsx(classes.search_bar_edit_text, local.class)}
				value={local.value}
				onInput={(event) => {
					local.onValueChange(event.currentTarget.value);
				}}
				{...others}
			/>
			<div class={classes.search_bar_left_icon} />
			<div class={classes.drawable__search_bar_edit_bg_selector} />
		</div>
	);
}
