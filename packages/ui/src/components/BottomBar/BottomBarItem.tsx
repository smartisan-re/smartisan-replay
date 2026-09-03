import clsx from "clsx";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender";
import classes from "./index.module.scss";

interface BottomBarItemProps extends useRender.ComponentProps<"button"> {
	iconProps: Omit<JSX.HTMLAttributes<HTMLSpanElement>, "children">;
	label: string;
	selected?: boolean;
}

export function BottomBarItem(props: BottomBarItemProps): JSX.Element {
	const [local, others] = splitProps(props, [
		"class",
		"children",
		"iconProps",
		"label",
		"ref",
		"render",
		"selected",
	]);
	const [iconLocal, iconOthers] = splitProps(local.iconProps, ["class"]);
	const content = () => (
		<>
			<span class={clsx(classes.icon, iconLocal.class)} aria-hidden="true" {...iconOthers} />
			<span class={classes.label}>{local.label}</span>
			{local.children as JSX.Element}
		</>
	);

	const element = useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return clsx(classes.item, local.class);
		},
		ref: local.ref,
		get children() {
			return content();
		},
		props: mergeProps(
			{
				get children() {
					return content();
				},
				get "data-active"() {
					return local.selected ? "true" : undefined;
				},
				get "aria-current"() {
					return local.selected ? ("page" as const) : undefined;
				},
			},
			others,
		),
	});

	return <>{element()}</>;
}
