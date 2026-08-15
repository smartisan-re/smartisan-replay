import { type JSX, splitProps } from "solid-js";
import {
	WindowMountScopeContext,
	type WindowMountScopeContextValue,
} from "./WindowMountScopeContext.tsx";

export interface WindowMountScopeProps extends WindowMountScopeContextValue {
	children?: JSX.Element;
}

/** Provides the container into which descendant Window.Portals mount. */
export function WindowMountScope(props: WindowMountScopeProps): JSX.Element {
	const [local, value] = splitProps(props, ["children"]);
	return (
		<WindowMountScopeContext.Provider value={value}>
			{local.children}
		</WindowMountScopeContext.Provider>
	);
}

export namespace WindowMountScope {
	export type Props = WindowMountScopeProps;
}
