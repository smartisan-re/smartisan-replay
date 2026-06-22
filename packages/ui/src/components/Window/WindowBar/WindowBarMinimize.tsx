import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import resourceClasses from "../resource.module.scss";

export interface WindowBarMinimizeProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarMinimize(props: WindowBarMinimizeProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<button
			class={clsx(resourceClasses.revone_captionbar_mouse_minimize, local.class)}
			{...others}
		/>
	);
}

export namespace WindowBarMinimize {
	export type Props = WindowBarMinimizeProps;
}
