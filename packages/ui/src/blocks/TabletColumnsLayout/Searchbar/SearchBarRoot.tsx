import clsx from "clsx";
import {
	createSearchBar,
	type SearchBarProps,
} from "../../../components/SearchBar/createSearchBar.ts";
import classes from "../index.module.scss";

interface TabletColumnsSearchBarProps extends SearchBarProps {}

export function SearchBarRoot(props: TabletColumnsSearchBarProps) {
	const { rootProps, inputProps, clearButtonProps } = createSearchBar(props);
	return (
		<div {...rootProps} class={clsx(classes.search_bar, rootProps.class)}>
			<input {...inputProps} class={clsx(classes.search_field, inputProps.class)} />
			<button {...clearButtonProps} class={clsx(classes.search_clear, clearButtonProps.class)} />
		</div>
	);
}
