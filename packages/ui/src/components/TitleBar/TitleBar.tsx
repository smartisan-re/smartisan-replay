import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

export type TitleBarSectionProps = Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;

export interface TitleBarProps extends Omit<
	JSX.HTMLAttributes<HTMLDivElement>,
	"title" | "children"
> {
	title: JSX.Element;
	startSection?: JSX.Element;
	startSectionProps?: TitleBarSectionProps;
	endSection?: JSX.Element;
	endSectionProps?: TitleBarSectionProps;
	shadow?: boolean;
}

/** A styled Smartisan title bar with application-owned actions. */
export function TitleBar(props: TitleBarProps): JSX.Element {
	const [local, rootProps] = splitProps(props, [
		"class",
		"title",
		"startSection",
		"startSectionProps",
		"endSection",
		"endSectionProps",
		"shadow",
	]);

	return (
		<div
			{...rootProps}
			class={clsx(classes.root, local.class)}
			data-shadow={local.shadow === false ? "false" : undefined}
		>
			<div
				{...local.startSectionProps}
				class={clsx(classes.section, classes.start_section, local.startSectionProps?.class)}
			>
				{local.startSection}
			</div>
			<h1 class={classes.title}>{local.title}</h1>
			<div
				{...local.endSectionProps}
				class={clsx(classes.section, classes.end_section, local.endSectionProps?.class)}
			>
				{local.endSection}
			</div>
		</div>
	);
}

export namespace TitleBar {
	export type Props = TitleBarProps;
	export type SectionProps = TitleBarSectionProps;
}
