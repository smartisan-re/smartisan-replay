import clsx from "clsx";
import { type JSX, mergeProps, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppLayoutMainToolbarProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
	startSection?: JSX.Element;
	startSectionProps?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
	content?: JSX.Element;
	contentProps?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
	endSection?: JSX.Element;
	endSectionProps?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
}

export function AppLayoutMainToolbar(props: AppLayoutMainToolbarProps) {
	const merged = mergeProps(
		{
			startSectionProps: {} as NonNullable<AppLayoutMainToolbarProps["startSectionProps"]>,
			contentProps: {} as NonNullable<AppLayoutMainToolbarProps["contentProps"]>,
			endSectionProps: {} as NonNullable<AppLayoutMainToolbarProps["endSectionProps"]>,
		},
		props,
	);

	const [local, rootOthers] = splitProps(merged, [
		"class",
		"startSection",
		"startSectionProps",
		"content",
		"contentProps",
		"endSection",
		"endSectionProps",
	]);

	const [startSectionLocal, startSectionOthers] = splitProps(local.startSectionProps, ["class"]);
	const [contentLocal, contentOthers] = splitProps(local.contentProps, ["class"]);
	const [endSectionLocal, endSectionOthers] = splitProps(local.endSectionProps, ["class"]);

	return (
		<div class={clsx(classes.fl_base_header, local.class)} {...rootOthers}>
			<div class={clsx(classes.startSection, startSectionLocal.class)} {...startSectionOthers}>
				{local.startSection}
			</div>
			<div class={contentLocal.class} {...contentOthers}>
				{local.content}
			</div>
			<div class={clsx(classes.endSection, endSectionLocal.class)} {...endSectionOthers}>
				{local.endSection}
			</div>
		</div>
	);
}
