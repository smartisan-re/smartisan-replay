import { WindowManager } from "../WindowManager/WindowManager";
import Desktop from "./components/Desktop";
import Dock from "./components/Dock";
import DesktopStatusBar from "./components/StatusBar";
import styles from "./index.module.scss";

export function System() {
	return (
		<div
			class={styles.root}
			style={{ display: "flex", "flex-direction": "column", height: "100%", overflow: "hidden" }}
		>
			<style>
				{`
      html {
      background: black;
      }
      `}
			</style>
			<div style={{ position: "relative", flex: 1 }}>
				<DesktopStatusBar />
				<Desktop />
				<WindowManager />
			</div>
			<Dock />
		</div>
	);
}
