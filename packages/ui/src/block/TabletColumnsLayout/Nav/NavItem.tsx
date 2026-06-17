import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "../index.module.scss";

interface NavItemProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function NavItem(props: NavItemProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<button
			type="button"
			class={clsx(classes.layout__nav_list_item_layout, local.class)}
			{...others}
		/>
	);
}
