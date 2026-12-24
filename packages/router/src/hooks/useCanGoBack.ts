import { useOptionalRouterHostScopeContext } from "../RouterHost/RouterHostScopeContext.tsx";

/** Returns a call-time history query for the current RouterHost.Scope. */
export function useCanGoBack(): () => boolean {
	const scope = useOptionalRouterHostScopeContext()!;
	return scope.history.canGoBack;
}
