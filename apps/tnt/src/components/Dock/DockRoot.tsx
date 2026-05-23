import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

export interface DockRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function DockRoot(props: DockRootProps) {
	const [local, others] = splitProps(props, ["class", "children"]);

	return (
		<div class={clsx(classes.root, classes.dark, local.class)} {...others}>
			<div class={classes.function_layout_left}>
				<button class={clsx(classes.function_btn, classes.function_search_all_btn)} />
				<button class={clsx(classes.function_btn, classes.function_internet_btn)} />
				<button class={clsx(classes.function_btn, classes.function_local_btn)} />
				<button class={clsx(classes.function_btn, classes.function_pills_btn)} />
				<button class={clsx(classes.function_btn, classes.function_bullet_btn)} />
				<button class={clsx(classes.handle_view, classes.spread)} />
			</div>

			<div class={classes.icons_container}>
				{/*
				<button class={clsx(styles.icon, styles.dock_big_bang)} />
				<button class={clsx(styles.icon, styles.dock_tools_sortout)} />
				<button class={clsx(styles.icon, styles.dock_tools_home)} />
				<button class={clsx(styles.icon, styles.dock_tools_multi)} />
				<button class={clsx(styles.icon, styles.dock_tools_launcher)} />
				<hr class={styles.dock_separation_line} />
				*/}

				{local.children}

				{/*
				<hr class={classes.dock_separation_line} />
				<button class={clsx(classes.icon, classes.dustbin_iv, classes.filled)} />
				*/}
			</div>

			<div class={classes.function_layout_right}>
				<button class={clsx(classes.function_btn, classes.function_screenshot_btn)} />
				<button class={clsx(classes.function_btn, classes.function_showpills_btn)} />
				<button class={clsx(classes.function_btn, classes.function_paste_btn)} />
				<button class={clsx(classes.function_btn, classes.function_folder_btn)} />
				<button class={clsx(classes.function_btn, classes.function_image_btn)} />
				<button class={clsx(classes.handle_view, classes.retract)} />
			</div>
		</div>
	);
}

export namespace DockRoot {
	export type Props = DockRootProps;
}
