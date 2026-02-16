import Desktop from "../Desktop";
import { WindowManager } from "../WindowManager/WindowManager";
import DesktopStatusBar from "./components/DesktopStatusBar";
import Dock from "./components/Dock";
import styles from "./index.module.scss";

export function DesktopSystemUI() {
	return (
		<div
			class={styles.root}
			style={{ display: "flex", "flex-direction": "column", height: "100%", overflow: "hidden" }}
		>
			<div style={{ position: "relative", flex: 1 }}>
				<DesktopStatusBar />
				<Desktop />
				<WindowManager />
			</div>
			<Dock />
		</div>
	);
}
