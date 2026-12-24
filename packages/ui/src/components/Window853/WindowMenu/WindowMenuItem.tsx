import clsx from "clsx";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { Menu as PrimitiveMenu } from "../../../primitives/Menu";
import classes from "./index.module.scss";

/** Window menu layout; render selects the behavior component before item handlers are attached. */
export function WindowMenuItem(props: WindowMenuItem.Props) {
	const [local, others] = splitProps(props, [
		"render",
		"class",
		"children",
		"icon",
		"entryProps",
		"iconProps",
		"contentProps",
	]);
	const [entryLocal, entryOthers] = splitProps(
		mergeProps(() => local.entryProps ?? {}),
		["class"],
	);
	const [iconLocal, iconOthers] = splitProps(
		mergeProps({ "aria-hidden": true as const }, () => local.iconProps ?? {}),
		["class"],
	);
	const [contentLocal, contentOthers] = splitProps(
		mergeProps(() => local.contentProps ?? {}),
		["class"],
	);
	const render = local.render ?? ((itemProps) => <PrimitiveMenu.Item {...itemProps} />);
	return render(
		mergeProps(others, {
			get class() {
				return clsx(classes.menuItem, local.class);
			},
			get children() {
				return (
					<div
						{...entryOthers}
						class={clsx(classes.revone_captionview_list_item_entry, entryLocal.class)}
					>
						<div
							{...iconOthers}
							class={clsx(classes.revone_captionview_list_item_img, iconLocal.class)}
						>
							{local.icon}
						</div>
						<div
							{...contentOthers}
							class={clsx(classes.revone_captionview_list_item_text, contentLocal.class)}
						>
							{local.children}
						</div>
					</div>
				);
			},
		}),
	);
}

export namespace WindowMenuItem {
	export interface RenderProps extends Omit<PrimitiveMenu.Item.Props, "render" | "children"> {
		children: JSX.Element;
	}

	export interface Props extends Omit<PrimitiveMenu.Item.Props, "children" | "render"> {
		/** Receives the layout and caller props; defaults to the ordinary Menu.Item behavior. */
		render?: (props: RenderProps) => JSX.Element;
		children?: JSX.Element;
		icon?: JSX.Element;
		entryProps?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
		iconProps?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
		contentProps?: Omit<JSX.HTMLAttributes<HTMLDivElement>, "children">;
	}
}
