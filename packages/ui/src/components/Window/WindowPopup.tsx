import clsx from "clsx";
import { type JSX, Show, splitProps } from "solid-js";
import classes from "./index.module.scss";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowPopupProps extends JSX.HTMLAttributes<HTMLDivElement> {
	variant?: typeof classes.darkVariantAttrName;
}

export function WindowPopup(props: WindowPopupProps) {
	const windowRootContext = useWindowRootContext();

	const [local, others] = splitProps(props, ["variant", "class"]);

	return (
		<Show when={windowRootContext.open()}>
			<div
				tabindex="-1"
				class={clsx(classes.popup, local.class)}
				{...{
					[`data-${classes.darkVariantAttrName}`]: local.variant,
					["aria-hidden"]: !windowRootContext.focused(),
				}}
				onFocusIn={() => windowRootContext.onFocusedChange(true)}
				onFocusOut={(e) => {
					if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
						windowRootContext.onFocusedChange(false);
					}
				}}
				{...others}
			/>
		</Show>
	);
}

export namespace WindowPopup {
	export type Props = WindowPopupProps;
}
