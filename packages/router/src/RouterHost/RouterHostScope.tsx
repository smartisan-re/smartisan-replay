import { onCleanup, type JSX } from "solid-js";
import { createManagedMemoryHistory } from "../history/createManagedMemoryHistory.ts";
import { useRouterHostRootContext } from "./RouterHostRootContext.tsx";
import {
	RouterHostScopeContext,
	type RouterHostScopeContextValue,
} from "./RouterHostScopeContext.tsx";

export interface RouterHostScopeProps {
	/** Stable identity of this concrete window/router instance. */
	scopeId: string;
	/** Stable identity shared by equivalent router scopes. */
	scopeKey: string;
	/** Initial scope-local URL when there is no matching browser URL. @default "/" */
	initialHref?: string;
	children?: JSX.Element;
}

/** Associates the nearest MemoryRouter with a host-managed scope. */
export function RouterHostScope(props: RouterHostScopeProps): JSX.Element {
	const root = useRouterHostRootContext();
	const initialHref = root.claimInitialLocation(props.scopeKey)?.href ?? props.initialHref;
	const history = createManagedMemoryHistory(initialHref);
	const unregisterHistory = root.registerScope({
		scopeId: props.scopeId,
		scopeKey: props.scopeKey,
		history,
	});

	const context: RouterHostScopeContextValue = {
		history,
	};

	onCleanup(unregisterHistory);

	return (
		<RouterHostScopeContext.Provider value={context}>
			{props.children}
		</RouterHostScopeContext.Provider>
	);
}

export namespace RouterHostScope {
	export type Props = RouterHostScopeProps;
}
