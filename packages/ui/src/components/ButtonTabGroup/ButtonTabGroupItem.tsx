import clsx from "clsx";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender";
import classes from "./index.module.scss";

interface ButtonTabGroupItemProps extends useRender.ComponentProps<"button"> {
	selected?: boolean;
}

export function ButtonTabGroupItem(props: ButtonTabGroupItemProps): JSX.Element {
	const [local, others] = splitProps(props, ["class", "children", "ref", "render", "selected"]);

	const element = useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return clsx(classes.item, local.class);
		},
		ref: local.ref,
		get children() {
			return local.children as JSX.Element;
		},
		props: mergeProps(
			{
				get children() {
					return local.children as JSX.Element;
				},
				get "data-activated"() {
					return local.selected ? "true" : undefined;
				},
				role: "tab" as const,
				get "aria-selected"() {
					return local.selected;
				},
				get tabIndex() {
					return local.selected ? 0 : -1;
				},
			},
			others,
		),
	});

	return <>{element()}</>;
}
