import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import resourceClasses from "../resource.module.scss";

export interface WindowBarPinProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarPin(props: WindowBarPinProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<button
			/* revone_captionview_popupmenu_pin */
			class={clsx(resourceClasses.revone_captionbar_mouse_pin, local.class)}
			aria-label={"钉在最前"}
			{...others}
		/>
	);
}

export namespace WindowBarPin {
	export type Props = WindowBarPinProps;
}
