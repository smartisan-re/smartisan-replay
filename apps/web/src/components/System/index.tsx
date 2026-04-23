import { Window } from "@workspace-packages/ui";
import { createSignal, Show } from "solid-js";
import Desktop from "./components/Desktop";
import Dock from "./components/Dock";
import DesktopStatusBar from "./components/StatusBar";
import classes from "./index.module.scss";

export function System() {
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
								<Window.Root open={open()} onOpenChange={(open) => setOpen(open)}>
									<Window.Portal>
										<Window.Popup
											style={{
												position: "absolute",
												left: `${0}px`,
												top: `${0}px`,
												"z-index": 100,
												width: `${200}px`,
												height: `${200}px`,
											}}
										>
											<Window.Bar.Preset.Regular />
											<Window.Content></Window.Content>
										</Window.Popup>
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
