import clsx from "clsx";
import { type JSX, mergeProps, splitProps } from "solid-js";
import classes from "../index.module.scss";

interface NavItemProps extends Omit<JSX.HTMLAttributes<HTMLButtonElement>, "children"> {
	startIcon?: JSX.Element;
	startIconProps?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
	content?: JSX.Element;
	contentProps?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
	subContent?: JSX.Element;
	subContentProps?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
}

export function NavItem(props: NavItemProps) {
	const merged = mergeProps(
		{
			type: "button" as const,

			startIconProps: {} as NonNullable<NavItemProps["startIconProps"]>,
			contentProps: {} as NonNullable<NavItemProps["contentProps"]>,
			subContentProps: {} as NonNullable<NavItemProps["subContentProps"]>,
		},
		props,
	);

	const [local, rootOthers] = splitProps(merged, [
		"class",
		"startIcon",
		"startIconProps",
		"content",
		"contentProps",
		"subContent",
		"subContentProps",
	]);

	const [startIconLocal, startIconOthers] = splitProps(local.startIconProps, ["class"]);
	const [contentLocal, contentOthers] = splitProps(local.contentProps, ["class"]);
	const [subContentLocal, subContentOthers] = splitProps(local.subContentProps, ["class"]);

	return (
		<button class={clsx(classes.layout__nav_list_item_layout, local.class)} {...rootOthers}>
			<div class={clsx(classes.left_icon, startIconLocal.class)} {...startIconOthers}>
				{local.startIcon}
			</div>
			<div class={clsx(classes.content, contentLocal.class)} {...contentOthers}>
				{local.content}
			</div>
			<div class={clsx(classes.sub_content, subContentLocal.class)} {...subContentOthers}>
				{local.subContent}
			</div>
		</button>
	);
}
