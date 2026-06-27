import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import resourceClasses from "../resource.module.scss";
import { useWindowRootContext } from "../WindowRootContext.tsx";

export interface WindowBarCloseProps extends JSX.HTMLAttributes<HTMLButtonElement> {}

export function WindowBarClose(props: WindowBarCloseProps) {
	const windowRootContext = useWindowRootContext();

	const [local, others] = splitProps(props, ["class"]);
	return (
		<button
			class={clsx(resourceClasses.revone_captionbar_mouse_close, local.class)}
			on:click={() => windowRootContext.onOpenChange(false)}
			{...others}
		/>
	);
}

export namespace WindowBarClose {
	export type Props = WindowBarCloseProps;
}
