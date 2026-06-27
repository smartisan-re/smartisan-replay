import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import resourceClasses from "../resource.module.scss";

export interface WindowBarMoreProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarMore(props: WindowBarMoreProps) {
	const [local, others] = splitProps(props, ["class"]);
	return (
		<button class={clsx(resourceClasses.revone_captionbar_mouse_more, local.class)} {...others} />
	);
}

export namespace WindowBarMore {
	export type Props = WindowBarMoreProps;
}
