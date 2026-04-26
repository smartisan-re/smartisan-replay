import clsx from "clsx";
import { type JSX, splitProps, For } from "solid-js";
import classes from "./index.module.scss";

export type IconCategory = "system" | "systemCommon" | "thirdParty";

interface CategoryOption {
	value: IconCategory;
	label: string;
	iconClass: string;
}

const CATEGORY_OPTIONS: CategoryOption[] = [
	{ value: "system", label: "系统图标", iconClass: "systemAppIcon" },
	{ value: "systemCommon", label: "系统通用图标", iconClass: "systemCommonIcon" },
	{ value: "thirdParty", label: "三方软件图标", iconClass: "thirdPartAppIcon" },
];

interface CategorySelectProps extends JSX.HTMLAttributes<HTMLDivElement> {
	value: IconCategory;
	onCategoryChange: (value: IconCategory) => void;
}

export default function CategorySelect(props: CategorySelectProps) {
	const [local, others] = splitProps(props, ["class", "value", "onCategoryChange"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<div class={classes.nav_collapsible_header}>
				<h4 class={classes.text}>类别</h4>
				<ul>
					<For each={CATEGORY_OPTIONS}>
						{(option) => (
							<li>
								<button
									type="button"
									class={classes.nav_list_item_layout}
									data-active={local.value === option.value}
									onClick={() => local.onCategoryChange(option.value)}
								>
									<div
										class={clsx(
											classes.left_icon,
											classes[option.iconClass as keyof typeof classes],
										)}
									></div>
									<div class={classes.content}>{option.label}</div>
								</button>
							</li>
						)}
					</For>
				</ul>
			</div>
		</div>
	);
}
