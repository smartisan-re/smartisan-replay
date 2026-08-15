import { type Accessor, createContext, useContext } from "solid-js";

export interface WindowBoundaryRect {
	left: number;
	top: number;
	width: number;
	height: number;
}

export interface WindowManagerRegistration {
	popupElement: Accessor<HTMLElement | undefined>;
	prepareFullscreen: () => void;
	focusContent: () => void;
	exitFullscreen: () => void;
	restore: () => void;
}

export interface WindowManagerContextValue {
	baseLayer: Accessor<number>;
	fullscreenLayer: Accessor<number>;
	activeWindowId: Accessor<string | undefined>;
	fullscreenOwnerId: Accessor<string | undefined>;
	registerWindow: (id: string, registration: WindowManagerRegistration) => () => void;
	setWindowAvailable: (id: string, available: boolean, options?: { retainLayer?: boolean }) => void;
	activateWindow: (id: string, options?: { focus?: boolean }) => void;
	restoreWindow: (id: string) => void;
	isWindowActive: (id: string) => boolean;
	isWindowInert: (id: string) => boolean;
	windowLayer: (id: string) => number;
	hasFullscreenWindow: Accessor<boolean>;
	requestFullscreen: (id: string) => void;
	releaseFullscreen: (id: string) => void;
	exitFullscreen: () => void;
	stageElement: Accessor<HTMLElement | undefined>;
	setStageElement: (element: HTMLElement | undefined) => void;
	stageRect: Accessor<WindowBoundaryRect | undefined>;
	setStageRect: (rect: WindowBoundaryRect | undefined) => void;
	workAreaElement: Accessor<HTMLElement | undefined>;
	setWorkAreaElement: (element: HTMLElement | undefined) => void;
	workAreaRect: Accessor<WindowBoundaryRect | undefined>;
	setWorkAreaRect: (rect: WindowBoundaryRect | undefined) => void;
	registerMinimizeAnchor: (id: string, element: HTMLElement) => () => void;
	minimizeAnchor: (id: string) => HTMLElement | undefined;
}

export const WindowManagerContext = createContext<WindowManagerContextValue>();

export function useOptionalWindowManagerContext(): WindowManagerContextValue | undefined {
	return useContext(WindowManagerContext);
}

export function useWindowManagerContext(): WindowManagerContextValue {
	const context = useOptionalWindowManagerContext();
	if (!context) throw new Error("Window manager parts must be used within Window.Manager");
	return context;
}
