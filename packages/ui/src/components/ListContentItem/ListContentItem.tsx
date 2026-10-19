import clsx from "clsx";
import { type JSX, mergeProps, Show, splitProps } from "solid-js";
import { useRender, type PropsOf, type RenderProp } from "../../hooks/useRender.tsx";
import classes from "./index.module.scss";

interface ListContentItemOwnProps {
	class?: string;
	startSection?: JSX.Element;
	defaultContent?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> & {
		title: JSX.Element;
		summary?: JSX.Element;
	};
	content?: JSX.Element;
	defaultEndSection?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> & {
		subtitle?: JSX.Element;
	};
	endSection?: JSX.Element;
}

export type ListContentItemProps<Tag extends "div" | "button" = "div"> = ListContentItemOwnProps &
	Omit<useRender.ComponentProps<Tag>, "title" | "children" | keyof ListContentItemOwnProps> &
	(Tag extends "button" ? { render: RenderProp<Tag> } : {});

export function ListContentItem<Tag extends "div" | "button" = "div">(
	props: ListContentItemProps<Tag>,
) {
	const [local, others] = splitProps(props, [
		"startSection",
		"defaultContent",
		"content",
		"defaultEndSection",
		"endSection",
		"class",
		"render",
		"ref",
	]);
	const [defaultContent, defaultContentProps] = splitProps(
		mergeProps(
			{ title: undefined },
			(): ListContentItemOwnProps["defaultContent"] => local.defaultContent,
		),
		["title", "summary"],
	);
	const [defaultEndSection, defaultEndSectionProps] = splitProps(
		mergeProps(
			{ subtitle: undefined },
			(): ListContentItemOwnProps["defaultEndSection"] => local.defaultEndSection,
		),
		["subtitle"],
	);

	const element = useRender<Tag>({
		get render() {
			// Button props require render; only the default div can reach this fallback.
			return local.render ?? ("div" as Tag);
		},
		get class() {
			return clsx(classes.layout__list_content_item_layout, local.class);
		},
		ref: local.ref,
		// splitProps removes only component-owned props; native attributes still belong to Tag.
		props: others as PropsOf<Tag>,
		children: (
			<>
				<Show when={local.startSection}>
					<div class={clsx(classes.left_container, classes.layout__list_content_left_image_view)}>
						{local.startSection}
					</div>
				</Show>
				<Show
					when={local.content}
					fallback={
						<div
							{...defaultContentProps}
							class={clsx(
								classes.mid_container,
								classes.layout__list_content_mid_primary_2line,
								defaultContentProps.class,
							)}
						>
							<div class={classes.item_title}>{defaultContent.title}</div>
							<Show when={defaultContent.summary}>
								<div class={classes.item_summary}>{defaultContent.summary}</div>
							</Show>
						</div>
					}
				>
					{local.content}
				</Show>
				<Show
					when={local.endSection}
					fallback={
						<div
							{...defaultEndSectionProps}
							class={clsx(
								classes.right_container,
								classes.layout__list_content_right_subtitle_arrow,
								defaultEndSectionProps.class,
							)}
						>
							<div class={classes.subtitle}>{defaultEndSection.subtitle}</div>
							<div class={classes.arrow}></div>
						</div>
					}
				>
					{local.endSection}
				</Show>
			</>
		),
	});

	return <>{element()}</>;
}

export namespace ListContentItem {
	export type Props<Tag extends "div" | "button" = "div"> = ListContentItemProps<Tag>;
}
