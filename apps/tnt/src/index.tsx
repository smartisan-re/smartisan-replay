import { Window } from "@sos/ui";
import { createSignal, Show } from "solid-js";
import Desktop from "./components/Desktop";
import Dock from "./components/Dock";
import DesktopStatusBar from "./components/StatusBar";
import classes from "./index.module.scss";

export default function App() {
	const [windowContainer, setWindowContainer] = createSignal<HTMLDivElement>();

	const [open, setOpen] = createSignal<boolean>(true);

	return (
		<>
			<Desktop />
			<div class={classes.root}>
				<DesktopStatusBar class={classes.statusBar} />
				<div ref={setWindowContainer} class={classes.windowContainer}>
					<Show when={windowContainer()}>
						{(container) => (
							<Window.Config portal={container()}>
								<Window.Root
									open={open()}
									onOpenChange={(open) => setOpen(open)}
									defaultSize={{ inline: 300, block: 200 }}
									defaultPosition={{ x: 200, y: 200 }}
								>
									<Window.Portal>
										<Window.Positioner style={{ "z-index": 100 }}>
											<Window.Popup>
												<Window.Bar.Preset.Regular />
												<Window.Content>123</Window.Content>
											</Window.Popup>
											<Window.Resizer />
										</Window.Positioner>
									</Window.Portal>
								</Window.Root>
							</Window.Config>
						)}
					</Show>
				</div>
				<Dock class={classes.dock} />
			</div>
		</>
	);
}
