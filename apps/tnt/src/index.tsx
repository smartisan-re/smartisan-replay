import Background from "@sos/app-tnt/components/Background";
import { Window } from "@sos/ui";
import { createSignal, Show } from "solid-js";
import Desktop from "./components/Desktop";
import Dock from "./components/Dock";
import DesktopStatusBar from "./components/StatusBar";
import classes from "./index.module.scss";

export default function App() {
	const [windowContainer, setWindowContainer] = createSignal<HTMLDivElement>();

	return (
		<div class={classes.wrapper}>
			<Background class={classes.background} />
			<div ref={setWindowContainer} class={classes.windowContainer}>
				<Show when={windowContainer()}>
					{(container) => (
						<Window.Config portal={container()}>
							<Desktop style={{ padding: "80px 0" }} />
						</Window.Config>
					)}
				</Show>
			</div>
			<div class={classes.root}>
				<DesktopStatusBar class={classes.statusBar} />
				<div />
				<Dock class={classes.dock} />
			</div>
		</div>
	);
}
