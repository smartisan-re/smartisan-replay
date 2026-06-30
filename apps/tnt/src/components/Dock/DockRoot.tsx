import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index853.module.scss";

export interface DockRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function DockRoot(props: DockRootProps) {
	const [local, others] = splitProps(props, ["class", "children"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<div class={classes.function_layout_left_new}>
				<button class={classes.search_view}>搜索</button>
				<button class={classes.function_tasks_btn} />
			</div>

			<div class={classes.quick_use_layout}>{local.children}</div>

			<div class={classes.function_layout_right_new}>
				<button class={clsx(classes.function_showpills_btn)} />
				<button class={clsx(classes.function_home_btn)} aria-label="回到桌面" />
			</div>
		</div>
	);
}

export namespace DockRoot {
	export type Props = DockRootProps;
}
