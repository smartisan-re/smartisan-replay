import clsx from "clsx";
import type { JSX } from "solid-js";
import {
	createSearchBar,
	type SearchBarClearButtonProps,
	type SearchBarInputProps,
	type SearchBarProps,
} from "./createSearchBar.ts";
import classes from "./index.module.scss";

export type { SearchBarClearButtonProps, SearchBarInputProps, SearchBarProps };

/** A complete, styled Smartisan search field. */
export function SearchBar(props: SearchBarProps): JSX.Element {
	const { rootProps, inputProps, clearButtonProps } = createSearchBar(props);

	return (
		<div
			{...rootProps}
			class={clsx(classes.search_bar_edit_layout, rootProps.class)}
			data-disabled={inputProps.disabled ? "" : undefined}
		>
			<input {...inputProps} class={clsx(classes.search_bar_edit_text, inputProps.class)} />
			<button
				{...clearButtonProps}
				class={clsx(classes.search_bar_clear_text, clearButtonProps.class)}
			/>
		</div>
	);
}

export namespace SearchBar {
	export type Props = SearchBarProps;
	export type InputProps = SearchBarInputProps;
	export type ClearButtonProps = SearchBarClearButtonProps;
}
