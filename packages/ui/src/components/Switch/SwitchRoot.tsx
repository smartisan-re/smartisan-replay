import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { Switch as PrimitiveSwitch } from "../../primitives/Switch/index.ts";
import classes from "./index.module.scss";

export interface SwitchRootProps extends Omit<PrimitiveSwitch.Root.Props, "children"> {
	children?: JSX.Element;
}

/** A Smartisan system switch; applications may override --switch-bottom-image. */
export function SwitchRoot(props: SwitchRootProps): JSX.Element {
	const [local, others] = splitProps(props, ["children", "class"]);

	return (
		<PrimitiveSwitch.Root {...others} class={clsx(classes.root, local.class)}>
			<span class={classes.track} aria-hidden="true" />
			<span class={classes.frame} aria-hidden="true" />
			{local.children}
		</PrimitiveSwitch.Root>
	);
}

export namespace SwitchRoot {
	export type Props = SwitchRootProps;
}
