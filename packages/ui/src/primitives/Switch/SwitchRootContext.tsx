import { createContext, type Accessor, useContext } from "solid-js";

interface SwitchRootContextValue {
	checked: Accessor<boolean>;
	disabled: Accessor<boolean>;
	readOnly: Accessor<boolean>;
}

export const SwitchRootContext = createContext<SwitchRootContextValue>();

export function useSwitchRootContext() {
	return useContext(SwitchRootContext)!;
}

export function createSwitchStateAttributes(context: SwitchRootContextValue) {
	return {
		get ["data-checked"]() {
			return context.checked() ? "" : undefined;
		},
		get ["data-unchecked"]() {
			return context.checked() ? undefined : "";
		},
		get ["data-disabled"]() {
			return context.disabled() ? "" : undefined;
		},
		get ["data-readonly"]() {
			return context.readOnly() ? "" : undefined;
		},
	};
}
