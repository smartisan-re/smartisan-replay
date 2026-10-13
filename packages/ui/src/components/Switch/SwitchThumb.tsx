import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { Switch as PrimitiveSwitch } from "../../primitives/Switch/index.ts";
import classes from "./index.module.scss";

export interface SwitchThumbProps extends PrimitiveSwitch.Thumb.Props {}

export function SwitchThumb(props: SwitchThumbProps): JSX.Element {
	const [local, others] = splitProps(props, ["class"]);
	return <PrimitiveSwitch.Thumb {...others} class={clsx(classes.thumb, local.class)} />;
}

export namespace SwitchThumb {
	export type Props = SwitchThumbProps;
}
