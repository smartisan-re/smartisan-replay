import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import resourceClasses from "../resource.module.scss";

export interface WindowBarReturnProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarReturn(props: WindowBarReturnProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<button class={clsx(resourceClasses.revone_captionbar_mouse_return, local.class)} {...others} />
	);
}

export namespace WindowBarReturn {
	export type Props = WindowBarReturnProps;
}
