import { createContext, type Accessor, useContext } from "solid-js";

export interface MenuGroupContextValue {
	labelId: Accessor<string | undefined>;
	setLabelId: (id: string | undefined) => void;
}

export const MenuGroupContext = createContext<MenuGroupContextValue>();

export function useMenuGroupContext(): MenuGroupContextValue {
	const context = useContext(MenuGroupContext);
	if (!context) {
		throw new Error("<Menu.GroupLabel> must be placed inside <Menu.Group> or <Menu.RadioGroup>.");
	}
	return context;
}
