import type { AppEntry } from "@sos/app/system";
import { type Accessor, createContext, useContext } from "solid-js";

export interface WindowSize {
	inline: number;
	block: number;
}

export interface WindowPosition {
	x: number;
	y: number;
}

export interface DesktopWindowState extends AppEntry {
	id: string;
	initialHref?: string;
	open: boolean;
	size: WindowSize;
	position: WindowPosition;
}

export interface DesktopRootContextProps {
	windowInstances: Record<string, DesktopWindowState>;
	creationOrder: Accessor<string[]>;
	containerElement: Accessor<HTMLElement | undefined>;
	setContainerElement: (el: HTMLElement | undefined) => void;
	openWindow: (id: string) => void;
	closeWindow: (id: string) => void;
	updateWindowSize: (id: string, size: WindowSize) => void;
	updateWindowPosition: (id: string, position: WindowPosition) => void;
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
