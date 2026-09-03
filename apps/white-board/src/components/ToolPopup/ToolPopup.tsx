import { Popover } from "@sos/ui/primitive";
import clsx from "clsx";
import { splitProps } from "solid-js";
import classes from "./ToolPopup.module.scss";

export interface ToolPopupProps extends Popover.Popup.Props {}

export function ToolPopup(props: ToolPopupProps) {
	const [local, others] = splitProps(props, ["children", "class"]);

	return (
		<Popover.Portal>
			<Popover.Positioner side="top" align="center">
				<Popover.Popup {...others} class={clsx(classes.root, local.class)}>
					{local.children}
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	);
}
