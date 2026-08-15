import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";

export interface MenuSeparatorProps extends useRender.ComponentProps<"div"> {}

/** A non-interactive visual separator between groups of menu items. */
export function MenuSeparator(props: MenuSeparatorProps): JSX.Element {
	const [local, others] = splitProps(props, ["children", "class", "ref", "render", "role"]);
	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get role() {
				return local.role ?? "separator";
			},
			"aria-orientation": "horizontal" as const,
		}),
	});

	return <>{element()}</>;
}

export namespace MenuSeparator {
	export type Props = MenuSeparatorProps;
}
