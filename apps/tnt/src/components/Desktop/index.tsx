import * as AppStore from "@sos/app-app-store";
import * as Compass from "@sos/app-compass";
import * as Note from "@sos/app-note";
import * as Settings from "@sos/app-settings";
import { Window } from "@sos/ui";
import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface DesktopProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export default function Desktop(props: DesktopProps): JSX.Element {
	const [local, others] = splitProps(props, ["class"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<Window.Root
				defaultOpen={false}
				defaultSize={{ inline: 500, block: 400 }}
				defaultPosition={{ x: 100, y: 100 }}
			>
				<Window.Trigger>
					<img src={Note.metadata.icon} alt={Note.metadata.name} width="64" height="64" />
				</Window.Trigger>
				<Window.Portal>
					<Window.Positioner>
						<Window.Popup>
							<Window.Bar.Preset.Regular titleProps={{ children: Note.metadata.name }} />
							<Window.Content>
								<Note.App />
							</Window.Content>
							<Window.Resizer />
						</Window.Popup>
					</Window.Positioner>
				</Window.Portal>
			</Window.Root>

			<Window.Root
				defaultOpen={false}
				defaultSize={{ inline: 500, block: 400 }}
				defaultPosition={{ x: 150, y: 150 }}
			>
				<Window.Trigger>
					<img src={Settings.metadata.icon} alt={Settings.metadata.name} width="64" height="64" />
				</Window.Trigger>
				<Window.Portal>
					<Window.Positioner>
						<Window.Popup>
							<Window.Bar.Preset.Regular titleProps={{ children: Settings.metadata.name }} />
							<Window.Content>
								<Settings.App />
							</Window.Content>
							<Window.Resizer />
						</Window.Popup>
					</Window.Positioner>
				</Window.Portal>
			</Window.Root>

			<Window.Root
				defaultOpen={false}
				defaultSize={{ inline: 500, block: 400 }}
				defaultPosition={{ x: 200, y: 50 }}
			>
				<Window.Trigger>
					<img src={AppStore.metadata.icon} alt={AppStore.metadata.name} width="64" height="64" />
				</Window.Trigger>
				<Window.Portal>
					<Window.Positioner>
						<Window.Popup>
							<Window.Bar.Preset.Regular titleProps={{ children: AppStore.metadata.name }} />
							<Window.Content>
								<AppStore.App />
							</Window.Content>
							<Window.Resizer />
						</Window.Popup>
					</Window.Positioner>
				</Window.Portal>
			</Window.Root>

			<Window.Root
				defaultOpen={true}
				defaultSize={{ inline: 500, block: 400 }}
				defaultPosition={{ x: 150, y: 150 }}
			>
				<Window.Trigger>
					<img src={Compass.metadata.icon} alt={Compass.metadata.name} width="64" height="64" />
				</Window.Trigger>
				<Window.Portal>
					<Window.Positioner>
						<Window.Popup>
							<Window.Bar.Preset.Regular titleProps={{ children: Compass.metadata.name }} />
							<Window.Content>
								<Compass.App />
							</Window.Content>
							<Window.Resizer />
						</Window.Popup>
					</Window.Positioner>
				</Window.Portal>
			</Window.Root>
		</div>
	);
}
