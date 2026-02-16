import { For, createMemo } from "solid-js";
import { getAppDefinition } from "../../../../apps/registry";
import { appStore, appActions } from "../../../../core/stores/appStore";
import { windowStore, windowActions } from "../../../../core/stores/windowStore";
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

export default function Dock() {
	const unpinnedRunningApps = createMemo(() => {
		return Object.values(appStore.apps)
			.filter((app) => !PINNED_APPS.includes(app.appDefinitionId))
			.map((app) => app.appDefinitionId)
			.filter((id, index, self) => self.indexOf(id) === index);
	});

	return (
		<div class={styles.root}>
			<div class="dock_function_layout_left">{/* 左侧功能区 (desktop_item_left_layout) */}</div>

			<div
				class="icons_container"
				style={{ display: "flex", gap: "10px", padding: "5px", color: "white" }}
			>
				<div class="quick_use_layout">💥🎙</div>

				<hr class={styles.dock_separation_line} />

				<For each={PINNED_APPS}>{(appDefId) => <TaskbarItem appDefId={appDefId} />}</For>

				<hr class={styles.dock_separation_line} />
				<div class="quick_use_layout">🗑</div>
			</div>

			<div class="dock_function_layout_right">{/* 右侧功能区 (desktop_item_right_layout) */}</div>

			<div class="hover-overlay" aria-hidden="true"></div>
		</div>
	);
}
