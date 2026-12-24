import { createContext, type Accessor, useContext } from "solid-js";

export interface RadioRootContextValue {
	checked: Accessor<boolean>;
	disabled: Accessor<boolean>;
	readOnly: Accessor<boolean>;
	required: Accessor<boolean>;
}

export const RadioRootContext = createContext<RadioRootContextValue>();

export function useRadioRootContext(): RadioRootContextValue {
	const context = useContext(RadioRootContext);
	if (!context) throw new Error("<Radio.Indicator> must be placed inside <Radio.Root>.");
	return context;
}
