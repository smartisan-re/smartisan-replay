import clsx from "clsx";
import { splitProps } from "solid-js";
import { Menu as PrimitiveMenu } from "../../../primitives/Menu";
import classes from "./index.module.scss";

export function WindowMenuSeparator(props: WindowMenuSeparator.Props) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<PrimitiveMenu.Separator
			{...others}
			class={clsx(classes.revone_captionview_list_item_divider, local.class)}
		/>
	);
}

export namespace WindowMenuSeparator {
	export type Props = PrimitiveMenu.Separator.Props;
}
