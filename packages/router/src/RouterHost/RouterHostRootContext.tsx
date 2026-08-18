import { createContext, useContext } from "solid-js";
import type {
	RouterHostLocation,
	RouterHostScopeRegistration,
} from "../history/createRouterHostCoordinator.ts";

export interface RouterHostRootContextValue {
	claimInitialLocation: (scopeKey: string) => RouterHostLocation | undefined;
	registerScope: (registration: RouterHostScopeRegistration) => () => void;
}

export const RouterHostRootContext = createContext<RouterHostRootContextValue>();

export function useRouterHostRootContext(): RouterHostRootContextValue {
	const context = useContext(RouterHostRootContext);
	if (!context) throw new Error("RouterHost.Scope must be used within RouterHost.Root");
	return context;
}
