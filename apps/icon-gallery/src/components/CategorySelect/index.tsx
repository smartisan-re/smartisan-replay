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
			<div class={classes.tv_item_nav_head}>
				<h4 class={classes.tv_nav_title}>类别</h4>
			</div>
			<ul>
				<For each={CATEGORY_OPTIONS}>
					{(option) => (
						<li>
							<button
								type="button"
								class={classes.tv_item_nav_title}
								data-active={local.value === option.value}
								onClick={() => local.onCategoryChange(option.value)}
							>
								<div
									class={clsx(
										classes.iv_nav_dot,
										classes[option.iconClass as keyof typeof classes],
									)}
								/>
								<span class={classes.tv_nav_title}>{option.label}</span>
							</button>
						</li>
					)}
				</For>
			</ul>
		</div>
	);
}
