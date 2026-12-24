import { createContext, type Accessor, useContext } from "solid-js";

export interface MenuSelectionItemContextValue {
	checked: Accessor<boolean>;
	disabled: Accessor<boolean>;
}

export const MenuSelectionItemContext = createContext<MenuSelectionItemContextValue>();

export function useMenuSelectionItemContext(partName: string): MenuSelectionItemContextValue {
	const context = useContext(MenuSelectionItemContext);
	if (!context) throw new Error(`${partName} must be placed inside its item.`);
	return context;
}

export interface MenuRadioGroupContextValue {
	value: Accessor<string | undefined>;
	disabled: Accessor<boolean>;
	setValue: (value: string) => void;
}

export const MenuRadioGroupContext = createContext<MenuRadioGroupContextValue>();

export function useMenuRadioGroupContext(): MenuRadioGroupContextValue {
	const context = useContext(MenuRadioGroupContext);
	if (!context) throw new Error("<Menu.RadioItem> must be placed inside <Menu.RadioGroup>.");
	return context;
}
