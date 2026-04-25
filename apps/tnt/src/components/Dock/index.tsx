import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import styles from "./index.module.scss";

interface DockProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export default function Dock(props: DockProps) {
	const [local, others] = splitProps(props, ["class"]);

	return (
		<div class={clsx(styles.root, styles.dark, local.class)} {...others}>
			<div class={styles.function_layout_left}>
				<button class={clsx(styles.function_btn, styles.function_search_all_btn)} />
				<button class={clsx(styles.function_btn, styles.function_internet_btn)} />
				<button class={clsx(styles.function_btn, styles.function_local_btn)} />
				<button class={clsx(styles.function_btn, styles.function_pills_btn)} />
				<button class={clsx(styles.function_btn, styles.function_bullet_btn)} />
				<button class={clsx(styles.handle_view, styles.spread)} />
			</div>

			<div class={styles.icons_container}>
				<button class={clsx(styles.icon, styles.dock_big_bang)} />
				<button class={clsx(styles.icon, styles.dock_tools_sortout)} />
				<button class={clsx(styles.icon, styles.dock_tools_home)} />
				<button class={clsx(styles.icon, styles.dock_tools_multi)} />
				<button class={clsx(styles.icon, styles.dock_tools_launcher)} />
				<hr class={styles.dock_separation_line} />
				<hr class={styles.dock_separation_line} />
				<button class={clsx(styles.icon, styles.dustbin_iv, styles.filled)} />
			</div>

			<div class={styles.function_layout_right}>
				<button class={clsx(styles.function_btn, styles.function_screenshot_btn)} />
				<button class={clsx(styles.function_btn, styles.function_showpills_btn)} />
				<button class={clsx(styles.function_btn, styles.function_paste_btn)} />
				<button class={clsx(styles.function_btn, styles.function_folder_btn)} />
				<button class={clsx(styles.function_btn, styles.function_image_btn)} />
				<button class={clsx(styles.handle_view, styles.retract)} />
			</div>
		</div>
	);
}
