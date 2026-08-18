import { createContext, useContext } from "solid-js";
import type { ManagedMemoryHistory } from "../history/createManagedMemoryHistory.ts";

export interface RouterHostScopeContextValue {
	readonly history: ManagedMemoryHistory;
}

export const RouterHostScopeContext = createContext<RouterHostScopeContextValue>();

export function useOptionalRouterHostScopeContext(): RouterHostScopeContextValue | undefined {
	return useContext(RouterHostScopeContext);
}
