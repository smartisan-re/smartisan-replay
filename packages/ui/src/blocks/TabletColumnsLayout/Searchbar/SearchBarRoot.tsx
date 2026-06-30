import { SearchBarRoot as SearchBarRootSos } from "@sos/ui/components/SearchBar/SearchBarRoot.tsx";
import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

interface SearchBarProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function SearchBarRoot(props: SearchBarProps) {
	const [local, others] = splitProps(props, ["class"]);
	return <SearchBarRootSos class={clsx(classes.search_bar, local.class)} {...others} />;
}
