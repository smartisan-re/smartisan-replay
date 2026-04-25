import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";
import resourceClasses from "./resource.module.scss";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowPopupProps extends JSX.HTMLAttributes<HTMLDivElement> {
	variant?: typeof classes.darkVariantAttrName;
}

export function WindowPopup(props: WindowPopupProps) {
	const windowRootContext = useWindowRootContext();

	const [local, others] = splitProps(props, ["variant", "class"]);

	return (
		<div
			tabindex="-1"
			class={clsx(resourceClasses.resource_window, classes.popup, local.class)}
			{...{
				[`data-${classes.darkVariantAttrName}`]: local.variant,
				["aria-hidden"]: !windowRootContext.focused(),
			}}
			onFocusIn={() => windowRootContext.onFocusedChange(true)}
			onFocusOut={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
					windowRootContext.onFocusedChange(false);
				}
			}}
			{...others}
		/>
	);
}

export namespace WindowPopup {
	export type Props = WindowPopupProps;
}
