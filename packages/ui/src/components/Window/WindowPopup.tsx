import { mergeRefs } from "@solid-primitives/refs";
import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";
import resourceClasses from "./resource.module.scss";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowPopupProps extends JSX.HTMLAttributes<HTMLDivElement> {
	variant?: typeof classes.darkVariantAttrValue;
	ref?: (el: HTMLDivElement) => void;
}

export function WindowPopup(props: WindowPopupProps) {
	const windowRootContext = useWindowRootContext();

	const [local, others] = splitProps(props, ["variant", "class", "ref"]);

	return (
		<div
			ref={mergeRefs(windowRootContext.setPopupElement, local.ref)}
			tabindex="-1"
			class={clsx(resourceClasses.resource_window, classes.popup, local.class)}
			{...{
				[`data-${classes.darkVariantAttrName}`]: local.variant,
			}}
			{...others}
		/>
	);
}

export namespace WindowPopup {
	export type Props = WindowPopupProps;
}
