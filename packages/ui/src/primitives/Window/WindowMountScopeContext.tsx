import { createContext, useContext } from "solid-js";

export interface WindowMountScopeContextValue {
	container: Node;
}

export const WindowMountScopeContext = createContext<WindowMountScopeContextValue>();

export function useOptionalWindowMountScopeContext(): WindowMountScopeContextValue | undefined {
	return useContext(WindowMountScopeContext);
}

export function useWindowMountScopeContext(): WindowMountScopeContextValue {
	const context = useOptionalWindowMountScopeContext();
	if (!context) throw new Error("Window.Portal must be used within Window.MountScope");
	return context;
}
