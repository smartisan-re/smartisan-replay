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
import * as Weather from "@sos/app-weather";
import * as WhiteBoard from "@sos/app-white-board";
import type { AppEntry } from "@sos/app/system";

export const apps: readonly AppEntry[] = [
	{ metadata: Note.metadata, Component: Note.App },
	{ metadata: Settings.metadata, Component: Settings.App },
	{ metadata: AppStore.metadata, Component: AppStore.App },
	{ metadata: Compass.metadata, Component: Compass.App },
	{ metadata: Browser.metadata, Component: Browser.App },
	{ metadata: Security.metadata, Component: Security.App },
	{ metadata: Calculator.metadata, Component: Calculator.App },
	{ metadata: Phone.metadata, Component: Phone.App },
	{ metadata: WhiteBoard.metadata, Component: WhiteBoard.App },
	{ metadata: Weather.metadata, Component: Weather.App },
	{ metadata: Clock.metadata, Component: Clock.App },
	{ metadata: Launcher.metadata, Component: Launcher.App },
	{ metadata: LockScreen.metadata, Component: LockScreen.App },
];
