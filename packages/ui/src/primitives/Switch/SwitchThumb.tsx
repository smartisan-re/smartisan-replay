import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { createSwitchStateAttributes, useSwitchRootContext } from "./SwitchRootContext.tsx";

export interface SwitchThumbProps extends useRender.ComponentProps<"span"> {}

/** The always-mounted visual indicator of the nearest switch's state. */
export function SwitchThumb(props: SwitchThumbProps): JSX.Element {
	const context = useSwitchRootContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render"]);
	const element = useRender({
		get render() {
			return local.render ?? "span";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: mergeProps(others, createSwitchStateAttributes(context), { "aria-hidden": true }),
	});

	return <>{element()}</>;
}

export namespace SwitchThumb {
	export type Props = SwitchThumbProps;
}
