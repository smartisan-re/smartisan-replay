import clsx from "clsx";
import { mergeProps, splitProps } from "solid-js";
import classes from "../Window/index.module.scss";
import { WindowBarClose } from "../Window/WindowBar/WindowBarClose.tsx";
import { WindowBarContent } from "../Window/WindowBar/WindowBarContent.tsx";
import { WindowBarMaximize } from "../Window/WindowBar/WindowBarMaximize.tsx";
import { WindowBarMinimize } from "../Window/WindowBar/WindowBarMinimize.tsx";
import { WindowBarMore } from "../Window/WindowBar/WindowBarMore.tsx";
import { WindowBarReturn } from "../Window/WindowBar/WindowBarReturn.tsx";
import { WindowBarRoot } from "../Window/WindowBar/WindowBarRoot.tsx";
import { WindowBarTitle } from "../Window/WindowBar/WindowBarTitle.tsx";
import { WindowDragRegion } from "../Window/WindowDragRegion.tsx";
import { useWindowRootContext } from "../Window/WindowRootContext.tsx";
import resourceClasses from "./resource.module.scss";

export interface WindowBarProps {
	rootProps?: WindowBarRoot.Props;
	contentProps?: WindowBarContent.Props;
	fullscreenProps?: WindowBarReturn.Props;
	dragRegionProps?: WindowDragRegion.Props;
	titleProps?: WindowBarTitle.Props;

	moreProps?: WindowBarMore.Props;

	minimizeProps?: WindowBarMinimize.Props;
	maximizeProps?: WindowBarMaximize.Props;
	closeProps?: WindowBarClose.Props;
}

export function WindowBar(props: WindowBarProps) {
	const merged = mergeProps(
		{
			rootProps: {} as NonNullable<WindowBarProps["rootProps"]>,
			dragRegionProps: {} as NonNullable<WindowBarProps["dragRegionProps"]>,
			contentProps: {} as NonNullable<WindowBarProps["contentProps"]>,
			fullscreenProps: {} as NonNullable<WindowBarProps["fullscreenProps"]>,
			titleProps: {} as NonNullable<WindowBarProps["titleProps"]>,

			moreProps: {} as NonNullable<WindowBarProps["moreProps"]>,

			minimizeProps: {} as NonNullable<WindowBarProps["minimizeProps"]>,
			maximizeProps: {} as NonNullable<WindowBarProps["maximizeProps"]>,
			closeProps: {} as NonNullable<WindowBarProps["closeProps"]>,
		},
		props,
	);

	const [local] = splitProps(merged, [
		"rootProps",
		"dragRegionProps",
		"contentProps",
		"fullscreenProps",
		"titleProps",

		"moreProps",

		"minimizeProps",
		"maximizeProps",
		"closeProps",
	]);

	const [dragRegionLocal, dragRegionOthers] = splitProps(local.dragRegionProps, ["class"]);
	const [contentLocal, contentOthers] = splitProps(local.contentProps, ["class"]);
	const [fullscreenLocal, fullscreenOthers] = splitProps(local.fullscreenProps, ["class"]);
	const [titleLocal, titleOthers] = splitProps(local.titleProps, ["class"]);
	const [moreLocal, moreOthers] = splitProps(local.moreProps, ["class"]);
	const [minimizeLocal, minimizeOthers] = splitProps(local.minimizeProps, ["class"]);
	const [maximizeLocal, maximizeOthers] = splitProps(local.maximizeProps, ["class"]);
	const [closeLocal, closeOthers] = splitProps(local.closeProps, ["class"]);

	const windowRootContext = useWindowRootContext();

	return (
		<div {...local.rootProps}>
			<WindowDragRegion class={clsx(dragRegionLocal.class)} {...dragRegionOthers} />
			<div
				class={clsx(
					resourceClasses.revone_captionbar_mouse_layout,
					classes.barContent,
					contentLocal.class,
				)}
				{...contentOthers}
			>
				<button
					class={clsx(resourceClasses.revone_captionbar_mouse_fullscreen, fullscreenLocal.class)}
					{...fullscreenOthers}
				/>
				<div
					class={clsx(resourceClasses.revone_captionbar_mouse_title, titleLocal.class)}
					{...titleOthers}
				/>
				<button
					class={clsx(resourceClasses.revone_captionbar_mouse_more, moreLocal.class)}
					{...moreOthers}
				/>
				<button
					class={clsx(resourceClasses.revone_captionbar_mouse_minimize, minimizeLocal.class)}
					{...minimizeOthers}
				/>
				<button
					class={clsx(resourceClasses.revone_captionbar_mouse_maximize, maximizeLocal.class)}
					{...maximizeOthers}
				/>
				<button
					class={clsx(resourceClasses.revone_captionbar_mouse_close, closeLocal.class)}
					on:click={() => windowRootContext.onOpenChange(false)}
					{...closeOthers}
				/>
			</div>
		</div>
	);
}

export namespace WindowBar {
	export type Props = WindowBarProps;
}
