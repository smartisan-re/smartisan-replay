import clsx from "clsx";
import { splitProps } from "solid-js";
import {
	SearchBar as SearchBarSos,
	type SearchBarProps,
} from "../../../components/SearchBar/SearchBar.tsx";
import classes from "../index.module.scss";

interface TabletColumnsSearchBarProps extends SearchBarProps {}

export function SearchBarRoot(props: TabletColumnsSearchBarProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <SearchBarSos class={clsx(classes.search_bar, local.class)} {...others} />;
}
