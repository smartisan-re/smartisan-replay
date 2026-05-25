import * as AppStore from "@sos/app-app-store";
import * as Browser from "@sos/app-browser";
import * as Compass from "@sos/app-compass";
import * as Note from "@sos/app-note";
import * as Security from "@sos/app-security";
import * as Settings from "@sos/app-settings";
import type { AppType } from "@sos/app/types";
import { For, type JSX } from "solid-js";
import { Desktop } from "../Desktop";
import classes from "./index.module.scss";

const PINNED_APPS: readonly AppType.Metadata[] = [
	AppStore.metadata,
	Note.metadata,
	Settings.metadata,
	Compass.metadata,
	Browser.metadata,
	Security.metadata,
];

export function DockWindowTriggerList(): JSX.Element {
	const desktopRootContext = Desktop.useDesktopRootContext();

	const isOpen = (id: string) => desktopRootContext.windowInstances[id]?.open === true;

	const nonPinnedOpenWindows = () => {
		const ids = desktopRootContext.creationOrder();
		const result = [];
		for (const id of ids) {
			if (PINNED_APPS.some((app) => app.id === id)) continue;
			const instance = desktopRootContext.windowInstances[id];
			if (instance?.open) result.push(instance);
		}
		return result;
	};

	return (
		<>
			<For each={PINNED_APPS}>
				{(app) => {
					const open = isOpen(app.id);
					return (
						<Desktop.WindowTrigger id={app.id} class={classes.icon}>
							<img src={app.icon} alt={app.name} width="48" height="48" />
						</Desktop.WindowTrigger>
					);
				}}
			</For>

			<For each={nonPinnedOpenWindows()}>
				{(windowState) => (
					<Desktop.WindowTrigger id={windowState.id}>
						<img
							src={windowState.metadata.icon}
							alt={windowState.metadata.name}
							width="48"
							height="48"
						/>
					</Desktop.WindowTrigger>
				)}
			</For>
		</>
	);
}
