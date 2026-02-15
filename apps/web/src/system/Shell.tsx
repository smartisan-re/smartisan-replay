import Desktop from "./Desktop";
import DesktopStatusBar from "./DesktopSystemUI/components/DesktopStatusBar";
import Dock from "./DesktopSystemUI/components/Dock";
import { WindowManager } from "./WindowManager/WindowManager";

export function Shell() {
	return (
		<div
			style={{ display: "flex", "flex-direction": "column", height: "100%", overflow: "hidden" }}
		>
			<div style={{ position: "relative", flex: 1, }}>
				<DesktopStatusBar />
				<Desktop />
				<WindowManager />
			</div>
			<Dock />
		</div>
	);
}
