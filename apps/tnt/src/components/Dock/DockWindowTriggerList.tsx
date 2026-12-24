import * as AppStore from "@sos/app-app-store";
import * as Browser from "@sos/app-browser";
import * as Calculator from "@sos/app-calculator";
import * as Clock from "@sos/app-clock";
import * as Compass from "@sos/app-compass";
import * as Launcher from "@sos/app-launcher";
import * as LockScreen from "@sos/app-lock-screen";
import * as Note from "@sos/app-note";
import * as Phone from "@sos/app-phone";
import * as Security from "@sos/app-security";
import * as Settings from "@sos/app-settings";
import { DockIcon } from "@sos/app-tnt/components/Dock/DockIcon.tsx";
import { DockIconImage } from "@sos/app-tnt/components/Dock/DockIconImage.tsx";
import * as Weather from "@sos/app-weather";
import * as WhiteBoard from "@sos/app-white-board";
import type { AppType } from "@sos/app/types";
import { For, type JSX } from "solid-js";
import { Desktop } from "../Desktop";
import classes from "./index853.module.scss";

const PINNED_APPS: readonly AppType.Metadata[] = [
	AppStore.metadata,
	Note.metadata,
	Settings.metadata,
	Compass.metadata,
	Browser.metadata,
	Security.metadata,
	Calculator.metadata,
	Phone.metadata,
	WhiteBoard.metadata,
	Weather.metadata,
	Clock.metadata,
	Launcher.metadata,
	LockScreen.metadata,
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
					return (
						<>
							<Desktop.WindowTrigger
								id={app.id}
								render={(props) => (
									<DockIcon dotCount={isOpen(app.id) ? 1 : 0} {...props}>
										<DockIconImage
											src={app.icon}
											alt={app.name}
											width="48"
											height="48"
											class={classes.app_icon_layout}
										/>
									</DockIcon>
								)}
							/>
						</>
					);
				}}
			</For>

			<For each={nonPinnedOpenWindows()}>
				{(windowState) => (
					<Desktop.WindowTrigger
						id={windowState.id}
						render={(props) => (
							<DockIcon dotCount={1} {...props}>
								<DockIconImage
									src={windowState.metadata.icon}
									alt={windowState.metadata.name}
									width="48"
									height="48"
								/>
							</DockIcon>
						)}
					/>
				)}
			</For>
		</>
	);
}
