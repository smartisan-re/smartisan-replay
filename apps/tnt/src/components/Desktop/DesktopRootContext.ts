import type { AppType } from "@sos/app/types";
import { type Accessor, type Component, createContext, useContext } from "solid-js";
import type { SetStoreFunction } from "solid-js/store";

export interface WindowSize {
	inline: number;
	block: number;
}

export interface WindowPosition {
	x: number;
	y: number;
}

export interface DesktopAppEntry {
	metadata: AppType.Metadata;
	Component: Component;
}

export interface DesktopWindowState {
	id: string;
	metadata: AppType.Metadata;
	Component: Component;
	open: boolean;
	size: WindowSize;
	position: WindowPosition;
}

export interface DesktopRootContextProps {
	registry: Record<string, DesktopAppEntry>;
	windowInstances: Record<string, DesktopWindowState>;
	setWindowInstances: SetStoreFunction<Record<string, DesktopWindowState>>;
	creationOrder: Accessor<string[]>;
	stackOrder: Accessor<string[]>;
	containerElement: Accessor<HTMLElement | undefined>;
	setContainerElement: (el: HTMLElement | undefined) => void;
	openWindow: (id: string) => void;
	closeWindow: (id: string) => void;
	raiseWindow: (id: string) => void;
	updateWindowSize: (id: string, size: WindowSize) => void;
	updateWindowPosition: (id: string, position: WindowPosition) => void;
	getZIndex: (id: string) => number;
	setPopupElement: (id: string, el: HTMLElement | undefined) => void;
}

export const DesktopRootContext = createContext<DesktopRootContextProps | null>(null);

export function useDesktopRootContext(): DesktopRootContextProps {
	const context = useContext(DesktopRootContext);
	if (!context) {
		throw new Error("useDesktopRootContext must be used within DesktopRootContext.Provider");
	}
	return context;
}

export namespace DesktopRootContext {
	export type Props = DesktopRootContextProps;
}
