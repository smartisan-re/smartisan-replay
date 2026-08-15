import { type JSX } from "solid-js";
import { MenuRootImpl, type MenuRootProps } from "../Menu/MenuRoot.tsx";

export interface ContextMenuRootProps extends MenuRootProps {}

/** Groups all parts of a context menu without rendering an element. */
export function ContextMenuRoot(props: ContextMenuRootProps): JSX.Element {
	return <MenuRootImpl {...props} kind="context-menu" />;
}

export namespace ContextMenuRoot {
	export type Props = ContextMenuRootProps;
}
