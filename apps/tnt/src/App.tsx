import Background from "@sos/app-tnt/components/Background";
import { Window } from "@sos/ui/primitive";
import classes from "./App.module.scss";
import { Desktop } from "./components/Desktop";
import { Dock } from "./components/Dock";

export default function App() {
	return (
		<div class={classes.root}>
			<Background class={classes.background} />
			<Desktop.Root>
				<Window.Stage class={classes.wrapper}>
					<Desktop.WindowsContainer class={classes.windowContainer}>
						<Desktop.WindowList />
					</Desktop.WindowsContainer>

					<Dock.Root class={classes.dock}>
						<Dock.WindowTriggerList />
					</Dock.Root>
				</Window.Stage>
			</Desktop.Root>
		</div>
	);
}
