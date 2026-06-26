import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { SearchBarRoot as SearchBarRootSos } from "../../../components/SearchBar/SearchBarRoot.tsx";
import classes from "../index.module.scss";

interface SearchBarProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function SearchBarRoot(props: SearchBarProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <SearchBarRootSos class={clsx(classes.search_bar, local.class)} {...others} />;
}
