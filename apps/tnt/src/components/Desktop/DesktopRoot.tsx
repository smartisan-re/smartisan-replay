import { type AppEntry, useSystem } from "@sos/app/system";
import { RouterHost } from "@sos/router";
import { Window } from "@sos/ui/primitive";
import { createSignal, type JSX } from "solid-js";
import { createStore, produce } from "solid-js/store";
import {
	DesktopRootContext,
	type DesktopWindowState,
	type WindowPosition,
	type WindowSize,
} from "./DesktopRootContext.ts";

export interface DesktopRootProps {
	class?: string;
	children?: JSX.Element;
}

export function DesktopRoot(props: DesktopRootProps): JSX.Element {
	const system = useSystem();
	let routerHost: RouterHost.Root.Handle;
	let windowManager: Window.Manager.Handle;

	const [windowInstances, setWindowInstances] = createStore<Record<string, DesktopWindowState>>({});
	const [creationOrder, setCreationOrder] = createSignal<string[]>([]);
	const [activeWindowId, setActiveWindowId] = createSignal<string>();
	const [containerElement, setContainerElement] = createSignal<HTMLElement | undefined>(undefined);

	const computeCenteredPosition = (
		size: WindowSize,
		offset: WindowPosition = { x: 0, y: 0 },
	): WindowPosition => {
		const containerRect = containerElement()?.getBoundingClientRect();
		const containerInline = containerRect?.width ?? window.innerWidth;
		const containerBlock = containerRect?.height ?? window.innerHeight;
		return {
			x: Math.max(0, Math.round((containerInline - size.inline) / 2) + offset.x),
			y: Math.max(0, Math.round((containerBlock - size.block) / 2) + offset.y),
		};
	};

	const createWindow = (
		entry: AppEntry,
		options?: { initialHref?: string; offset?: WindowPosition },
	) => {
		const { id, windowOptions } = entry.metadata;
		const initialSize: WindowSize = {
			inline: windowOptions.defaultWidth,
			block: windowOptions.defaultHeight,
		};
		setWindowInstances(id, {
			...entry,
			id,
			initialHref: options?.initialHref,
			open: true,
			size: initialSize,
			position: computeCenteredPosition(initialSize, options?.offset),
		});
		setCreationOrder((current) => [...current, id]);
	};

	const openWindow = (id: string) => {
		if (!windowInstances[id]) createWindow(system.apps.getById(id)!);
	};

	const handleInitialScope = (appKey: string | undefined) => {
		const entry = appKey ? system.apps.getByKey(appKey) : undefined;
		if (entry) {
			createWindow(entry);
			return;
		}

		createWindow(system.apps.getByKey("browser")!, { offset: { x: -100, y: -50 } });
		createWindow(system.apps.getByKey("app-store")!);
		createWindow(system.apps.getByKey("note")!, {
			initialHref: "/notes/about-project",
			offset: { x: 100, y: 50 },
		});
	};

	const closeWindow = (id: string) => {
		setCreationOrder((current) => current.filter((entryId) => entryId !== id));
		setWindowInstances(
			produce((state) => {
				delete state[id];
			}),
		);
	};

	const updateWindowSize = (id: string, size: WindowSize) => {
		setWindowInstances(id, "size", size);
	};

	const updateWindowPosition = (id: string, position: WindowPosition) => {
		setWindowInstances(id, "position", position);
	};

	const handleStageClick = (event: MouseEvent) => {
		const anchor = event.composedPath().find((node) => node instanceof HTMLAnchorElement);
		if (!anchor) return;
		const href = anchor.getAttribute("href");
		if (!href) return;

		const isPlainClick =
			!event.defaultPrevented &&
			event.button === 0 &&
			!event.metaKey &&
			!event.ctrlKey &&
			!event.altKey &&
			!event.shiftKey;
		if (
			!isPlainClick ||
			anchor.hasAttribute("target") ||
			anchor.hasAttribute("download") ||
			anchor.rel.toLowerCase().split(/\s+/).includes("external")
		) {
			return;
		}

		const location = system.apps.parseUrl(href);
		if (!location) return;
		const app = system.apps.getByKey(location.appKey);
		if (!app) return;

		event.preventDefault();
		windowManager.exitFullscreen();

		const id = app.metadata.id;
		const existing = windowInstances[id];
		if (!existing) createWindow(app, { initialHref: location.href });
		windowManager.restoreWindow(id);
		if (existing) routerHost.push(id, location.href);
	};

	return (
		<RouterHost.Root
			ref={(host) => (routerHost = host)}
			activeScopeId={activeWindowId()}
			onInitialScope={handleInitialScope}
		>
			<Window.Manager
				ref={(manager) => (windowManager = manager)}
				onActiveWindowChange={setActiveWindowId}
			>
				<DesktopRootContext.Provider
					value={{
						windowInstances,
						creationOrder,
						containerElement,
						setContainerElement,
						openWindow,
						closeWindow,
						updateWindowSize,
						updateWindowPosition,
					}}
				>
					<Window.Stage class={props.class} onClick={handleStageClick}>
						{props.children}
					</Window.Stage>
				</DesktopRootContext.Provider>
			</Window.Manager>
		</RouterHost.Root>
	);
}

export namespace DesktopRoot {
	export type Props = DesktopRootProps;
}
