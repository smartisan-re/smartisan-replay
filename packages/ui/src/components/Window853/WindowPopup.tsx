import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { WindowPopup as WindowPopupPrimitive } from "../../primitives/Window/WindowPopup.tsx";
import classes from "../Window/index.module.scss";
import resourceClasses from "./resource.module.scss";

export interface WindowPopupProps extends WindowPopupPrimitive.Props {
	variant?: "dark";
}

export function WindowPopup(props: WindowPopupProps): JSX.Element {
	const [local, others] = splitProps(props, ["variant", "class"]);
	return (
		<WindowPopupPrimitive
			{...others}
			class={clsx(resourceClasses.resource_window, classes.popup, local.class)}
			data-variant={local.variant}
		/>
	);
}

export namespace WindowPopup {
	export type Props = WindowPopupProps;
}
