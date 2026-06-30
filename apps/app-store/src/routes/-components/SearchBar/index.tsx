import { useLocation, useNavigate, useSearchParams } from "@solidjs/router";
import clsx from "clsx";
import { createEffect, createSignal, type JSX, splitProps, untrack } from "solid-js";
import classes from "./index.module.scss";

interface SearchBarProps extends JSX.HTMLAttributes<HTMLInputElement> {}

const SEARCH_PATH = "/search";

export default function SearchBar(props: SearchBarProps) {
	const [local, others] = splitProps(props, ["class"]);

	const [searchParams] = useSearchParams<{ query?: string }>();
	const location = useLocation();
	const navigate = useNavigate();

	const [text, setText] = createSignal(searchParams.query ?? "");

	// Keep input in sync with the URL (e.g. router-driven changes / leaving search).
	// `untrack` so this effect only re-runs on URL change, not on every keystroke.
	createEffect(() => {
		const query = searchParams.query ?? "";
		if (query !== untrack(text)) setText(query);
	});

	const handleInput = (value: string) => {
		setText(value);
		const trimmed = value.trim();
		const onSearch = location.pathname === SEARCH_PATH;

		if (trimmed) {
			navigate(`${SEARCH_PATH}?query=${encodeURIComponent(value)}`, { replace: onSearch });
		} else if (onSearch) {
			navigate("/", { replace: true });
		}
	};

	return (
		<div class={classes.root}>
			<input
				type="search"
				placeholder="搜索"
				class={clsx(classes.search_bar_edit_text, local.class)}
				value={text()}
				onInput={(event) => {
					handleInput(event.currentTarget.value);
				}}
				{...others}
			/>
			<div class={classes.search_bar_left_icon} />
			<div class={classes.drawable__search_bar_edit_bg_selector} />
		</div>
	);
}
