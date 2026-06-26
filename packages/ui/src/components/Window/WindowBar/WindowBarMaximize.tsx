import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import resourceClasses from "../resource.module.scss";

export interface WindowBarMaximizeProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarMaximize(props: WindowBarMaximizeProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<button
			class={clsx(resourceClasses.revone_captionbar_mouse_maximize, local.class)}
			{...others}
		/>
	);
}

export namespace WindowBarMaximize {
	export type Props = WindowBarMaximizeProps;
}
