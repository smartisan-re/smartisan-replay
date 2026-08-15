import { type Accessor, createContext, type Setter, useContext } from "solid-js";

export interface WindowOverlayScopeContextValue {
	viewportElement: Accessor<HTMLElement | undefined>;
	setViewportElement: Setter<HTMLElement | undefined>;
	scopeElement: Accessor<HTMLElement | undefined>;
	setScopeElement: Setter<HTMLElement | undefined>;
}

export const WindowOverlayScopeContext = createContext<WindowOverlayScopeContextValue>();

export function useWindowOverlayScopeContext(): WindowOverlayScopeContextValue | undefined {
	return useContext(WindowOverlayScopeContext);
}
