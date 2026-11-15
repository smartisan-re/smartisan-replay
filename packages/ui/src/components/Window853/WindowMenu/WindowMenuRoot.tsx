import { splitProps } from "solid-js";
import { Menu } from "../../../primitives/Menu";
import { createWindowMoreMenu, WindowMoreMenuContext } from "../WindowMoreMenuContext.tsx";

/** Provides the window's MoreMenuPortal registrations; Menu.Root owns menu interaction state. */
export function WindowMenuRoot(props: WindowMenuRoot.Props) {
	const moreMenu = createWindowMoreMenu();
	const [local, others] = splitProps(props, ["disabled"]);
	return (
		<WindowMoreMenuContext.Provider value={moreMenu}>
			<Menu.Root {...others} disabled={local.disabled || moreMenu.entries().length === 0} />
		</WindowMoreMenuContext.Provider>
	);
}

export namespace WindowMenuRoot {
	export type Props = Menu.Root.Props;
}
