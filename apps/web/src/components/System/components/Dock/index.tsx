import clsx from "clsx";
import { createMemo, type JSX, splitProps } from "solid-js";
import { appStore, appActions } from "../../../appStore";
import { getAppDefinition } from "../../../registry";
import { windowStore, windowActions } from "../../../windowStore";
import styles from "./index.module.scss";

const PINNED_APPS = ["calculator", "notepad", "filemanager"];

function WindowItem(props: { windowId: string }) {
	const window = createMemo(() => windowStore.windows[props.windowId]);
	const isFocused = createMemo(() => windowStore.focusedWindowId === props.windowId);

	const handleClick = () => {
		const win = window();
		if (!win) return;

		if (win.minimized) {
			// 如果最小化了，恢复并激活
			windowActions.toggleMinimize(props.windowId);
			windowActions.focusWindow(props.windowId);
		} else if (isFocused()) {
			// 如果已经是激活状态，最小化
			windowActions.toggleMinimize(props.windowId);
		} else {
			// 如果未激活，激活它
			windowActions.focusWindow(props.windowId);
		}
	};

	return (
		<div onClick={handleClick} style={{ padding: "2px 5px", cursor: "pointer" }}>
			{window()?.title} - {window()?.minimized ? "已最小化" : isFocused() ? "已激活" : "未激活"}
		</div>
	);
}

function TaskbarItem(props: { appDefId: string }) {
	const appDef = getAppDefinition(props.appDefId);

	const runningInstances = createMemo(() => {
		return Object.values(appStore.apps).filter((app) => app.appDefinitionId === props.appDefId);
	});

	const isRunning = createMemo(() => runningInstances().length > 0);
	const allWindows = createMemo(() => {
		return runningInstances().flatMap((app) => app.windows);
	});

	const handleAppClick = () => {
		if (!isRunning()) {
			const appId = appActions.createApp(props.appDefId);
			appActions.createWindowForApp(appId, {
				title: appDef?.name || "App",
				x: 100 + Math.random() * 200,
				y: 100 + Math.random() * 150,
				width: 600,
				height: 400,
			});
		}
	};

	return (
		<div style={{ "font-size": "36px", filter: "drop-shadow(0 2px 8px rgba(0, 0, 0, 0.25))" }}>
			<div onClick={handleAppClick} style={{ cursor: "pointer" }}>
				{appDef?.icon}
				{/* {appDef?.name} {isRunning() ? "" : "(未运行)"} */}
			</div>
			{/* <For each={allWindows()}>{(winId) => <WindowItem windowId={winId} />}</For> */}
		</div>
	);
}

interface DockProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export default function Dock(props: DockProps) {
	const [local, others] = splitProps(props, ["class"]);

	const unpinnedRunningApps = createMemo(() => {
		return Object.values(appStore.apps)
			.filter((app) => !PINNED_APPS.includes(app.appDefinitionId))
			.map((app) => app.appDefinitionId)
			.filter((id, index, self) => self.indexOf(id) === index);
	});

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
