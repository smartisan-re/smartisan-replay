import { For, Show } from "solid-js";
import { windowStore } from "../windowStore";
import { ExampleWindow } from "./ExampleWindow.tsx";

export function WindowManager() {
	return (
		<div
			style={{
				width: "100%",
				height: "100%",
				"pointer-events": "none",
			}}
		>
			<For each={windowStore.windowStack}>
				{(windowId, index) => {
					const window = windowStore.windows[windowId];
					if (!window) return null;

					return (
						<Show when={!window.minimized}>
							<div style={{ "pointer-events": "auto" }}>
								<ExampleWindow
									id={window.id}
									title={window.title}
									x={window.x}
									y={window.y}
									width={window.width}
									height={window.height}
									zIndex={index()}
									focused={windowStore.focusedWindowId === windowId}
									maximized={window.maximized}
								>
									<div>App Content: {window.appInstanceId}</div>
								</ExampleWindow>
							</div>
						</Show>
					);
				}}
			</For>
		</div>
	);
}
