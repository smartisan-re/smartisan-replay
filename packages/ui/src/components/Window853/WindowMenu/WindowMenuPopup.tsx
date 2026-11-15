import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { Menu as PrimitiveMenu } from "../../../primitives/Menu";
import classes from "./index.module.scss";

/** The Smartisan 8.5.3 window menu surface, used inside a Menu.Root. */
export function WindowMenuPopup(props: WindowMenuPopup.Props) {
	const [local, others] = splitProps(props, ["children", "class"]);
	return (
		<PrimitiveMenu.Popup
			{...others}
			class={clsx(classes.revone_captionview_place_holder, local.class)}
		>
			<div class={classes.revone_captionview_popup_listview}>{local.children}</div>
		</PrimitiveMenu.Popup>
	);
}

export namespace WindowMenuPopup {
	export interface Props extends Omit<PrimitiveMenu.Popup.Props, "children"> {
		children?: JSX.Element;
	}
}
