import clsx from "clsx";
import { type JSX, mergeProps, Show, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import classes from "./index.module.scss";

interface ListContentItemProps extends Omit<useRender.ComponentProps<"div">, "title" | "children"> {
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

export function ListContentItem(props: ListContentItemProps) {
	const merged = mergeProps(
		{
			defaultContent: {} as NonNullable<ListContentItemProps["defaultContent"]>,
			defaultEndSection: {} as NonNullable<ListContentItemProps["defaultEndSection"]>,
		},
		props,
	);

	const [local, others] = splitProps(merged, [
		"startSection",
		"defaultContent",
		"content",
		"defaultEndSection",
		"endSection",
		"class",

		"render",
		"ref",
	]);
	const [defaultContent, defaultContentProps] = splitProps(local.defaultContent, [
		"title",
		"summary",
	]);
	const [defaultEndSection, defaultEndSectionProps] = splitProps(local.defaultEndSection, [
		"subtitle",
	]);

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return clsx(classes.layout__list_content_item_layout, local.class);
		},
		ref: local.ref,
		props: others,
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
							class={clsx(
								classes.mid_container,
								classes.layout__list_content_mid_primary_2line,
								defaultContentProps.class,
							)}
							{...defaultContentProps}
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
							class={clsx(
								classes.right_container,
								classes.layout__list_content_right_subtitle_arrow,
								defaultEndSectionProps.class,
							)}
							{...defaultEndSectionProps}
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
