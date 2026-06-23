import * as AppStore from "@sos/app-app-store";
import * as Browser from "@sos/app-browser";
import * as Calculator from "@sos/app-calculator";
import * as Compass from "@sos/app-compass";
import * as Note from "@sos/app-note";
import * as Security from "@sos/app-security";
import * as Settings from "@sos/app-settings";
import baseStyleConfig from "@sos/app-tnt/base.module.scss";
import { createSignal, type JSX } from "solid-js";
import { createStore, produce } from "solid-js/store";
import {
	type DesktopAppEntry,
	DesktopRootContext,
	type DesktopWindowState,
	type WindowPosition,
	type WindowSize,
} from "./DesktopRootContext.ts";

const WINDOW_BASE_Z_INDEX = Number(baseStyleConfig.window_base_z_index);

const REGISTERED_APPS: readonly DesktopAppEntry[] = [
	{ metadata: Note.metadata, Component: Note.App },
	{ metadata: Settings.metadata, Component: Settings.App },
	{ metadata: AppStore.metadata, Component: AppStore.App },
	{ metadata: Compass.metadata, Component: Compass.App },
	{ metadata: Browser.metadata, Component: Browser.App },
	{ metadata: Security.metadata, Component: Security.App },
	{ metadata: Calculator.metadata, Component: Calculator.App },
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
	const [stackOrder, setStackOrder] = createSignal<string[]>([]);
	const [containerElement, setContainerElement] = createSignal<HTMLElement | undefined>(undefined);

	// id -> popup HTMLElement，非响应式，仅用于命令式 focus
	const popupElements = new Map<string, HTMLElement>();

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
		setStackOrder((current) => [...current, id]);
		return initialState;
	};

	const raiseWindow = (id: string) => {
		setStackOrder((current) => {
			if (current[current.length - 1] === id) return current;
			if (!current.includes(id)) return current;
			const filtered = current.filter((entryId) => entryId !== id);
			filtered.push(id);
			return filtered;
		});
	};

	const openWindow = (id: string) => {
		const ensured = ensureWindow(id);
		if (!ensured) return;
		raiseWindow(id);
	};

	const closeWindow = (id: string) => {
		if (!windowInstances[id]) return;
		const previousStack = stackOrder();
		const wasTop = previousStack[previousStack.length - 1] === id;

		setCreationOrder((current) => current.filter((entryId) => entryId !== id));
		setStackOrder((current) => current.filter((entryId) => entryId !== id));
		setWindowInstances(
			produce((state) => {
				delete state[id];
			}),
		);
		popupElements.delete(id);

		if (wasTop) {
			const nextStack = stackOrder();
			const nextTopId = nextStack[nextStack.length - 1];
			if (nextTopId) {
				queueMicrotask(() => {
					popupElements.get(nextTopId)?.focus({ preventScroll: true });
				});
			}
		}
	};

	const updateWindowSize = (id: string, size: WindowSize) => {
		if (!windowInstances[id]) return;
		setWindowInstances(id, "size", size);
	};

	const updateWindowPosition = (id: string, position: WindowPosition) => {
		if (!windowInstances[id]) return;
		setWindowInstances(id, "position", position);
	};

	const getZIndex = (id: string): number => {
		const index = stackOrder().indexOf(id);
		return index < 0 ? WINDOW_BASE_Z_INDEX : WINDOW_BASE_Z_INDEX + index;
	};

	const setPopupElement = (id: string, el: HTMLElement | undefined) => {
		if (el) popupElements.set(id, el);
		else popupElements.delete(id);
	};

	return (
		<DesktopRootContext.Provider
			value={{
				registry,
				windowInstances,
				setWindowInstances,
				creationOrder,
				stackOrder,
				containerElement,
				setContainerElement,
				openWindow,
				closeWindow,
				raiseWindow,
				updateWindowSize,
				updateWindowPosition,
				getZIndex,
				setPopupElement,
			}}
		>
			{props.children}
		</DesktopRootContext.Provider>
	);
}

export namespace DesktopRoot {
	export type Props = DesktopRootProps;
}
