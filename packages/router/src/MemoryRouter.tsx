import {
	MemoryRouter as SolidMemoryRouter,
	type MemoryRouterProps as SolidMemoryRouterProps,
} from "@solidjs/router";
import type { JSX } from "solid-js";
import { useOptionalRouterHostScopeContext } from "./RouterHost/RouterHostScopeContext.tsx";

type MemoryRouterProps = Omit<SolidMemoryRouterProps, "children" | "explicitLinks" | "rootLoad"> & {
	children?: JSX.Element;
};

export function MemoryRouter(props: MemoryRouterProps) {
	const scope = useOptionalRouterHostScopeContext();
	if (!scope) return <SolidMemoryRouter explicitLinks {...props} />;
	if (props.history) {
		throw new Error("MemoryRouter cannot use a custom history within RouterHost.Scope");
	}
	return <SolidMemoryRouter explicitLinks {...props} history={scope.history.solid} />;
}
