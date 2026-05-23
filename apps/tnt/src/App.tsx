import Background from "@sos/app-tnt/components/Background";
import classes from "./App.module.scss";
import { Desktop } from "./components/Desktop";
import { Dock } from "./components/Dock";
import DesktopStatusBar from "./components/StatusBar";

export default function App() {
	return (
		<div class={classes.root}>
			<Background class={classes.background} />
			<Desktop.Root>
				<div class={classes.wrapper}>
					<DesktopStatusBar class={classes.statusBar} />
					<Desktop.WindowsContainer class={classes.windowContainer}>
						<Desktop.WindowList />
					</Desktop.WindowsContainer>

					<Dock.Root class={classes.dock}>
						<Dock.WindowTriggerList />
					</Dock.Root>
				</div>
			</Desktop.Root>
		</div>
	);
}
