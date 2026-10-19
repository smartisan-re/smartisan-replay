import clsx from "clsx";
import { splitProps } from "solid-js";
import type { RenderProp } from "../../hooks/useRender.tsx";
import { ListContentItem, type ListContentItemProps } from "./ListContentItem";
import classes from "./ListContentItemCheck.module.scss";

export interface ListContentItemCheckProps extends Omit<
	ListContentItemProps<"button">,
	"defaultEndSection" | "render"
> {
	checked: boolean;
	render?: RenderProp<"button">;
}

/** A native-button selected row; selection behavior and accessibility roles belong to the caller. */
export function ListContentItemCheck(props: ListContentItemCheckProps) {
	const [local, others] = splitProps(props, ["checked", "class", "endSection", "render"]);
	return (
		<ListContentItem
			{...others}
			render={local.render ?? "button"}
			class={clsx(classes.root, local.class)}
			data-checked={local.checked ? "" : undefined}
			endSection={local.endSection ?? <span class={classes.icon} aria-hidden="true" />}
		/>
	);
}

export namespace ListContentItemCheck {
	export type Props = ListContentItemCheckProps;
}
