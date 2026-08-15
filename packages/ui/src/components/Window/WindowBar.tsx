import clsx from "clsx";
import { type JSX, mergeProps, Show, splitProps } from "solid-js";
import { WindowClose } from "../../primitives/Window/WindowClose.tsx";
import { WindowMaximize } from "../../primitives/Window/WindowMaximize.tsx";
import { WindowMinimize } from "../../primitives/Window/WindowMinimize.tsx";
import classes from "./index.module.scss";
import resourceClasses from "./resource.module.scss";
import { WindowDragRegion } from "./WindowDragRegion.tsx";

type ButtonProps = JSX.ButtonHTMLAttributes<HTMLButtonElement>;

export interface WindowBarProps {
	barProps?: JSX.HTMLAttributes<HTMLDivElement>;
	barContentProps?: JSX.HTMLAttributes<HTMLDivElement>;
	dragRegionProps?: WindowDragRegion.Props;
	title?: JSX.Element;
	titleProps?: JSX.HTMLAttributes<HTMLDivElement>;

	withReturnButton?: boolean;
	returnButtonProps?: ButtonProps;
	withPinButton?: boolean;
	pinButtonProps?: ButtonProps;
	withMoreButton?: boolean;
	moreButtonProps?: ButtonProps;
	withSeparator?: boolean;
	separatorProps?: JSX.HTMLAttributes<HTMLHRElement>;
	withMinimizeButton?: boolean;
	minimizeButtonProps?: WindowMinimize.Props;
	withMaximizeButton?: boolean;
	maximizeButtonProps?: WindowMaximize.Props;
	withCloseButton?: boolean;
	closeButtonProps?: WindowClose.Props;
}

interface WindowBarButtonProps extends ButtonProps {
	baseClass?: string;
	enabled: boolean;
}

function WindowBarButton(props: WindowBarButtonProps) {
	const [local, others] = splitProps(props, ["baseClass", "class", "enabled"]);
	return (
		<Show when={local.enabled}>
			<button type="button" {...others} class={clsx(local.baseClass, local.class)} />
		</Show>
	);
}

export function WindowBar(props: WindowBarProps): JSX.Element {
	const merged = mergeProps(
		{
			barProps: {} as NonNullable<WindowBarProps["barProps"]>,
			barContentProps: {} as NonNullable<WindowBarProps["barContentProps"]>,
			dragRegionProps: {} as NonNullable<WindowBarProps["dragRegionProps"]>,
			titleProps: {} as NonNullable<WindowBarProps["titleProps"]>,
			returnButtonProps: {} as NonNullable<WindowBarProps["returnButtonProps"]>,
			pinButtonProps: {} as NonNullable<WindowBarProps["pinButtonProps"]>,
			moreButtonProps: {} as NonNullable<WindowBarProps["moreButtonProps"]>,
			separatorProps: {} as NonNullable<WindowBarProps["separatorProps"]>,
			minimizeButtonProps: {} as NonNullable<WindowBarProps["minimizeButtonProps"]>,
			maximizeButtonProps: {} as NonNullable<WindowBarProps["maximizeButtonProps"]>,
			closeButtonProps: {} as NonNullable<WindowBarProps["closeButtonProps"]>,
			withReturnButton: true,
			withPinButton: true,
			withMoreButton: true,
			withSeparator: true,
			withMinimizeButton: true,
			withMaximizeButton: true,
			withCloseButton: true,
		},
		props,
	);

	const [barLocal, barOthers] = splitProps(merged.barProps, ["class", "children"]);
	const [barContentLocal, barContentOthers] = splitProps(merged.barContentProps, [
		"class",
		"children",
	]);
	const [dragRegionLocal, dragRegionOthers] = splitProps(merged.dragRegionProps, [
		"class",
		"children",
	]);
	const [titleLocal, titleOthers] = splitProps(merged.titleProps, ["class", "children"]);
	const [separatorLocal, separatorOthers] = splitProps(merged.separatorProps, [
		"class",
		"children",
	]);
	const [closeButtonLocal, closeButtonOthers] = splitProps(merged.closeButtonProps, [
		"class",
		"children",
	]);

	return (
		<div {...barOthers} class={clsx(classes.barRoot, barLocal.class)}>
			<WindowDragRegion {...dragRegionOthers} class={clsx(dragRegionLocal.class)}>
				{dragRegionLocal.children}
			</WindowDragRegion>
			<div
				{...barContentOthers}
				class={clsx(
					resourceClasses.revone_captionbar_mouse_layout,
					classes.barContent,
					barContentLocal.class,
				)}
			>
				<WindowBarButton
					aria-label="返回"
					{...merged.returnButtonProps}
					enabled={merged.withReturnButton}
					baseClass={resourceClasses.revone_captionbar_mouse_return}
				/>
				<div
					{...titleOthers}
					class={clsx(resourceClasses.revone_captionbar_mouse_title, titleLocal.class)}
				>
					{titleLocal.children ?? merged.title}
				</div>
				<WindowBarButton
					aria-label="钉在最前"
					{...merged.pinButtonProps}
					enabled={merged.withPinButton}
					baseClass={resourceClasses.revone_captionbar_mouse_pin}
				/>
				<WindowBarButton
					aria-label="更多"
					{...merged.moreButtonProps}
					enabled={merged.withMoreButton}
					baseClass={resourceClasses.revone_captionbar_mouse_more}
				/>
				<Show when={merged.withSeparator}>
					<hr
						{...separatorOthers}
						class={clsx(resourceClasses.revone_captionbar_mouse_split, separatorLocal.class)}
					/>
				</Show>
				<Show when={merged.withMinimizeButton}>
					<WindowMinimize
						aria-label="最小化"
						{...merged.minimizeButtonProps}
						class={clsx(
							resourceClasses.revone_captionbar_mouse_minimize,
							merged.minimizeButtonProps.class,
						)}
					/>
				</Show>
				<Show when={merged.withMaximizeButton}>
					<WindowMaximize
						aria-label="最大化"
						{...merged.maximizeButtonProps}
						class={clsx(
							resourceClasses.revone_captionbar_mouse_maximize,
							merged.maximizeButtonProps.class,
						)}
					/>
				</Show>
				<Show when={merged.withCloseButton}>
					<WindowClose
						aria-label="关闭"
						{...closeButtonOthers}
						class={clsx(resourceClasses.revone_captionbar_mouse_close, closeButtonLocal.class)}
					>
						{closeButtonLocal.children}
					</WindowClose>
				</Show>
			</div>
		</div>
	);
}

export namespace WindowBar {
	export type Props = WindowBarProps;
}
