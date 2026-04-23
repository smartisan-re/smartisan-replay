import { Window } from "@workspace-packages/ui";
import { For } from "solid-js";
import { windowActions } from "@/components/windowStore.ts";
import { appActions } from "../../../appStore.ts";
import { APP_REGISTRY, type AppDefinition } from "../../../registry.ts";
import styles from "./index.module.scss";

function DesktopIcon(props: { app: AppDefinition }) {
	const handleDoubleClick = () => {
		const appId = appActions.createApp(props.app.id);
		appActions.createWindowForApp(appId, {
			title: props.app.name,
			x: 100 + Math.random() * 200,
			y: 100 + Math.random() * 150,
			width: 600,
			height: 400,
		});
	};

	return (
		<div onDblClick={handleDoubleClick} style={{ padding: "10px", cursor: "pointer" }}>
			<div style={{ "font-size": "48px" }}>{props.app.icon}</div>
			<div style={{ color: "white" }}>{props.app.name}</div>
		</div>
	);
}

export default function Desktop() {
	const apps = Object.values(APP_REGISTRY);

	return (
		<>
			<div class={styles.background} />
			<div
				class={styles.content}
				style={{
					display: "grid",
					"grid-template-columns": "repeat(auto-fill, 100px)",
					padding: "20px",
				}}
			>
				<For each={apps}>{(app) => <DesktopIcon app={app} />}</For>
			</div>
		</>
	);
}
