import { For, createMemo } from "solid-js";
import { appStore, appActions } from "../../../appStore";
import { getAppDefinition } from "../../../registry";
import { windowStore, windowActions } from "../../../windowStore";
import DrawableDockBg from "../../resources/dock_bg";
import DrawableDockBigBangDesktop from "../../resources/dock_big_bang_desktop";
import DrawableDockHome from "../../resources/dock_home";
import DrawableDockNewIdeapillsSelector from "../../resources/dock_new_ideapills_selector";
import DrawableDockQuickBg from "../../resources/dock_quick_bg";
import DrawableDockQuickIdeapillsBg from "../../resources/dock_quick_ideapills_bg";
import DrawableDockScreenshotApp from "../../resources/dock_screenshot_app";
import DrawableDockToolsLauncherDesktop from "../../resources/dock_tools_launcher_desktop";
import DrawableDockWinMultiIcon from "../../resources/dock_win_multi_icon";
import DrawableSearchBg from "../../resources/search_bg";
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
		<DrawableDockBg class={styles.root}>
			<div class={styles.function_layout_left_new}>
				<DrawableSearchBg
					class={styles.search_view}
					style={{
						width: "200px",
						height: "44px",
					}}
				/>

				<DrawableDockQuickBg style={{ position: "relative" }}>
					<DrawableDockWinMultiIcon
						style={{
							position: "absolute",
							margin: "auto",
							inset: 0,
							width: "18px",
							height: "18px",
						}}
					/>
				</DrawableDockQuickBg>
			</div>
			<div class={styles.icons_container}>
				<DrawableDockToolsLauncherDesktop />
				<DrawableDockScreenshotApp />
				<DrawableDockBigBangDesktop />
			</div>
			<div class={styles.function_layout_right_new}>
				<DrawableDockQuickIdeapillsBg
					style={{ display: "inline-block", width: "44px", height: "44px", position: "relative" }}
				>
					<DrawableDockNewIdeapillsSelector
						style={{
							position: "absolute",
							margin: "auto",
							inset: 0,
							width: "18px",
							height: "18px",
						}}
					/>
				</DrawableDockQuickIdeapillsBg>

				<DrawableDockHome style={{ display: "inline-block", width: "100px", height: "44px" }} />
			</div>
		</DrawableDockBg>
	);
}
