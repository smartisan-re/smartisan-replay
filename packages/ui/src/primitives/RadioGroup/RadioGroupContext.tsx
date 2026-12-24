import { createContext, type Accessor, useContext } from "solid-js";

export interface RadioGroupChangeEventDetails {
	reason: "none";
	event: Event;
	cancel: () => void;
	allowPropagation: () => void;
	readonly isCanceled: boolean;
	readonly isPropagationAllowed: boolean;
	trigger: Element | undefined;
}

export function createRadioGroupChangeEventDetails(event: Event): RadioGroupChangeEventDetails {
	let canceled = false;
	let propagationAllowed = false;

	return {
		reason: "none",
		event,
		cancel: () => {
			canceled = true;
		},
		allowPropagation: () => {
			propagationAllowed = true;
		},
		get isCanceled() {
			return canceled;
		},
		get isPropagationAllowed() {
			return propagationAllowed;
		},
		trigger: undefined,
	};
}

export interface RadioGroupItemRegistration {
	element: HTMLElement;
	input: HTMLInputElement;
	checked: Accessor<boolean>;
	disabled: Accessor<boolean>;
}

export interface RadioGroupContextValue {
	checkedValue: Accessor<unknown>;
	disabled: Accessor<boolean>;
	readOnly: Accessor<boolean>;
	required: Accessor<boolean>;
	form: Accessor<string | undefined>;
	name: Accessor<string | undefined>;
	touched: Accessor<boolean>;
	setTouched: (touched: boolean) => void;
	setCheckedValue: (value: unknown, event: Event) => void;
	items: Accessor<RadioGroupItemRegistration[]>;
	registerItem: (item: RadioGroupItemRegistration) => () => void;
	refreshInput: (item: RadioGroupItemRegistration) => void;
	highlightedElement: Accessor<HTMLElement | undefined>;
	setHighlightedElement: (element: HTMLElement | undefined) => void;
	syncInputs: () => void;
}

export const RadioGroupContext = createContext<RadioGroupContextValue>();

export function useRadioGroupContext(): RadioGroupContextValue | undefined {
	return useContext(RadioGroupContext);
}
