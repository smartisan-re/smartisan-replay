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
import { RouterHost } from "@sos/router";
import { Window } from "@sos/ui/primitive";
import { createSignal, type JSX } from "solid-js";
import { createStore, produce } from "solid-js/store";
import {
	type DesktopAppEntry,
	DesktopRootContext,
	type DesktopWindowState,
	type WindowPosition,
	type WindowSize,
} from "./DesktopRootContext.ts";

const REGISTERED_APPS: readonly DesktopAppEntry[] = [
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

export interface DesktopRootProps {
	children?: JSX.Element;
}

export function DesktopRoot(props: DesktopRootProps): JSX.Element {
	const registry: Record<string, DesktopAppEntry> = Object.fromEntries(
		REGISTERED_APPS.map((entry) => [entry.metadata.id, entry]),
	);

	const [windowInstances, setWindowInstances] = createStore<Record<string, DesktopWindowState>>({});
	const [creationOrder, setCreationOrder] = createSignal<string[]>([]);
	const [activeWindowId, setActiveWindowId] = createSignal<string>();
	const [containerElement, setContainerElement] = createSignal<HTMLElement | undefined>(undefined);

	const computeCenteredPosition = (size: WindowSize): WindowPosition => {
		const containerRect = containerElement()?.getBoundingClientRect();
		const containerInline = containerRect?.width ?? window.innerWidth;
		const containerBlock = containerRect?.height ?? window.innerHeight;
		return {
			x: Math.max(0, Math.round((containerInline - size.inline) / 2)),
			y: Math.max(0, Math.round((containerBlock - size.block) / 2)),
		};
	};

	const ensureWindow = (id: string): DesktopWindowState | undefined => {
		const existing = windowInstances[id];
		if (existing) return existing;

		const entry = registry[id];
		if (!entry) {
			console.warn(`Desktop: unknown app id "${id}"`);
			return undefined;
		}
		const windowOptions = entry.metadata.windowOptions;
		if (!windowOptions) {
			console.warn(`Desktop: app "${id}" has no windowOptions, cannot open as window`);
			return undefined;
		}

		const initialSize: WindowSize = {
			inline: windowOptions.defaultWidth,
			block: windowOptions.defaultHeight,
		};
		const initialPosition = computeCenteredPosition(initialSize);
		const initialState: DesktopWindowState = {
			id,
			metadata: entry.metadata,
			Component: entry.Component,
			open: true,
			size: initialSize,
			position: initialPosition,
		};
		setWindowInstances(id, initialState);
		setCreationOrder((current) => [...current, id]);
		return initialState;
	};

	const openWindow = (id: string) => {
		ensureWindow(id);
	};

	const openApp = (appKey: string) => {
		const entry = REGISTERED_APPS.find((entry) => entry.metadata.appKey === appKey);
		if (!entry) {
			console.warn(`Desktop: unknown app key "${appKey}"`);
			return;
		}
		openWindow(entry.metadata.id);
	};

	const closeWindow = (id: string) => {
		if (!windowInstances[id]) return;
		setCreationOrder((current) => current.filter((entryId) => entryId !== id));
		setWindowInstances(
			produce((state) => {
				delete state[id];
			}),
		);
	};

	const updateWindowSize = (id: string, size: WindowSize) => {
		if (!windowInstances[id]) return;
		setWindowInstances(id, "size", size);
	};

	const updateWindowPosition = (id: string, position: WindowPosition) => {
		if (!windowInstances[id]) return;
		setWindowInstances(id, "position", position);
	};

	return (
		<RouterHost.Root activeScopeId={activeWindowId()} onRequestOpen={openApp}>
			<Window.Manager onActiveWindowChange={setActiveWindowId}>
				<DesktopRootContext.Provider
					value={{
						registry,
						windowInstances,
						setWindowInstances,
						creationOrder,
						containerElement,
						setContainerElement,
						openWindow,
						closeWindow,
						updateWindowSize,
						updateWindowPosition,
					}}
				>
					{props.children}
				</DesktopRootContext.Provider>
			</Window.Manager>
		</RouterHost.Root>
	);
}

export namespace DesktopRoot {
	export type Props = DesktopRootProps;
}
