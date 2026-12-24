import { createContext, type Accessor, useContext } from "solid-js";
import type { MenuAlign, MenuSide } from "./MenuPositioner.tsx";

export interface MenuPositionerContextValue {
	side: Accessor<MenuSide>;
	align: Accessor<MenuAlign>;
}

export const MenuPositionerContext = createContext<MenuPositionerContextValue>();

export function useMenuPositionerContext(): MenuPositionerContextValue {
	const context = useContext(MenuPositionerContext);
	if (!context) throw new Error("<Menu.Popup> must be placed inside <Menu.Positioner>.");
	return context;
}
