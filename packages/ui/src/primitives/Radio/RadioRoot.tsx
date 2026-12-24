import { mergeRefs } from "@solid-primitives/refs";
import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	type JSX,
	mergeProps,
	onCleanup,
	splitProps,
	type Ref,
} from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import {
	type RadioGroupItemRegistration,
	useRadioGroupContext,
} from "../RadioGroup/RadioGroupContext.tsx";
import { RadioRootContext, type RadioRootContextValue } from "./RadioRootContext.tsx";

const visuallyHidden: JSX.CSSProperties = {
	"clip-path": "inset(50%)",
	overflow: "hidden",
	"white-space": "nowrap",
	border: "0",
	padding: "0",
	width: "1px",
	height: "1px",
	margin: "-1px",
	position: "fixed",
	top: "0",
	left: "0",
};

const visuallyHiddenInput: JSX.CSSProperties = {
	"clip-path": "inset(50%)",
	overflow: "hidden",
	"white-space": "nowrap",
	border: "0",
	padding: "0",
	width: "1px",
	height: "1px",
	margin: "-1px",
	position: "absolute",
};

function serializeValue(value: unknown): string {
	if (value == null) return "";
	if (typeof value === "string") return value;
	try {
		return JSON.stringify(value);
	} catch {
		// oxlint-disable-next-line typescript-eslint/no-base-to-string -- Matches Base UI's form serialization fallback.
		return String(value);
	}
}

function dispatchClickWithModifiers(
	target: Element,
	sourceEvent: Pick<MouseEvent, "shiftKey" | "ctrlKey" | "altKey" | "metaKey">,
): void {
	const ownerWindow = target.ownerDocument.defaultView;
	if (!ownerWindow) return;
	const ClickEvent = ownerWindow.PointerEvent ?? ownerWindow.MouseEvent;
	target.dispatchEvent(
		new ClickEvent("click", {
			bubbles: true,
			cancelable: true,
			composed: true,
			shiftKey: sourceEvent.shiftKey,
			ctrlKey: sourceEvent.ctrlKey,
			altKey: sourceEvent.altKey,
			metaKey: sourceEvent.metaKey,
		}),
	);
}

function findAssociatedLabel(input: HTMLInputElement): HTMLLabelElement | undefined {
	if (input.parentElement?.tagName === "LABEL") return input.parentElement as HTMLLabelElement;
	const nextSibling = input.nextElementSibling;
	const LabelElement = input.ownerDocument.defaultView?.HTMLLabelElement;
	if (LabelElement && nextSibling instanceof LabelElement && nextSibling.htmlFor === input.id) {
		return nextSibling;
	}
	return input.labels?.[0] ?? undefined;
}

export interface RadioRootProps<Value = unknown> extends Omit<
	useRender.ComponentProps<"span">,
	"value"
> {
	/** The unique identifying value of the radio in a group. */
	value: Value;
	/** Whether the component should ignore user interaction. */
	disabled?: boolean;
	/** Whether the user must choose a value before submitting a form. */
	required?: boolean;
	/** Whether the user should be unable to select the radio button. */
	readOnly?: boolean;
	/** A ref to access the hidden radio input. */
	inputRef?: Ref<HTMLInputElement>;
	/** Whether the rendered element is a native button. @default false */
	nativeButton?: boolean;
}

/** Represents the radio button itself and renders a hidden native radio input beside it. */
export function RadioRoot<Value = unknown>(props: RadioRootProps<Value>): JSX.Element {
	const group = useRadioGroupContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"value",
		"disabled",
		"required",
		"readOnly",
		"inputRef",
		"nativeButton",
		"id",
		"role",
		"tabIndex",
		"aria-checked",
		"aria-disabled",
		"aria-labelledby",
		"onClick",
		"onFocus",
		"onBlur",
		"onKeyDown",
		"onKeyUp",
		"data-checked",
		"data-unchecked",
		"data-disabled",
		"data-readonly",
		"data-required",
	]);
	const [radioElement, setRadioElement] = createSignal<HTMLElement>();
	const [inputElement, setInputElement] = createSignal<HTMLInputElement>();
	const [fallbackAriaLabelledBy, setFallbackAriaLabelledBy] = createSignal<string>();
	const uniqueId = createUniqueId();
	const visualId = `radio-${uniqueId}`;
	const inputId = createMemo(() => local.id ?? `radio-input-${uniqueId}`);
	const disabled = createMemo(() => (group?.disabled() ?? false) || (local.disabled ?? false));
	const readOnly = createMemo(() => (group?.readOnly() ?? false) || (local.readOnly ?? false));
	const required = createMemo(() => (group?.required() ?? false) || (local.required ?? false));
	const checked = createMemo(() =>
		group ? group.checkedValue() === local.value : local.value === ("" as Value),
	);
	let pendingInputEvent: Event | undefined;

	createEffect(() => {
		const element = radioElement();
		const input = inputElement();
		if (!group || !element || !input) return;
		const registration: RadioGroupItemRegistration = {
			element,
			input,
			checked,
			disabled,
		};
		const unregister = group.registerItem(registration);
		createEffect(() => {
			checked();
			disabled();
			group.refreshInput(registration);
		});
		onCleanup(unregister);
	});

	createEffect(() => {
		const input = inputElement();
		const currentInputId = inputId();
		if (!input || local["aria-labelledby"] || local.nativeButton) {
			setFallbackAriaLabelledBy(undefined);
			return;
		}
		const label = findAssociatedLabel(input);
		if (!label) {
			setFallbackAriaLabelledBy(undefined);
			return;
		}
		if (!label.id) label.id = `${currentInputId}-label`;
		setFallbackAriaLabelledBy(label.id || undefined);
	});

	onCleanup(() => {
		if (group && group.highlightedElement() === radioElement()) {
			group.setHighlightedElement(undefined);
		}
	});

	const handleClick: JSX.EventHandler<HTMLSpanElement, MouseEvent> = (event) => {
		if (callHandler(event, local.onClick)) return;
		if (disabled() || readOnly()) return;
		event.currentTarget.focus();
		event.preventDefault();
		const input = inputElement();
		if (input) dispatchClickWithModifiers(input, event);
	};

	const handleFocus: JSX.EventHandler<HTMLSpanElement, FocusEvent> = (event) => {
		if (callHandler(event, local.onFocus)) return;
		group?.setHighlightedElement(event.currentTarget);
		if (!group || disabled() || readOnly() || !group.touched()) return;
		const input = inputElement();
		input?.click();
		group.setTouched(false);
	};

	const handleBlur: JSX.EventHandler<HTMLSpanElement, FocusEvent> = (event) => {
		callHandler(event, local.onBlur);
	};

	const handleKeyDown: JSX.EventHandler<HTMLSpanElement, KeyboardEvent> = (event) => {
		if (callHandler(event, local.onKeyDown)) return;
		if (event.key === "Enter") {
			event.preventDefault();
			return;
		}
		if (!local.nativeButton && event.key === " ") {
			event.preventDefault();
		}
	};

	const handleKeyUp: JSX.EventHandler<HTMLSpanElement, KeyboardEvent> = (event) => {
		if (callHandler(event, local.onKeyUp)) return;
		if (local.nativeButton || event.key !== " ") return;
		event.preventDefault();
		dispatchClickWithModifiers(event.currentTarget, event);
	};

	const handleInputClick: JSX.EventHandler<HTMLInputElement, MouseEvent> = (event) => {
		pendingInputEvent = event;
		queueMicrotask(() => {
			if (pendingInputEvent === event) pendingInputEvent = undefined;
		});
		event.stopPropagation();
	};

	const handleInputChange: JSX.EventHandler<HTMLInputElement, Event> = (event) => {
		if (!group) {
			event.currentTarget.checked = checked();
			return;
		}
		if (disabled() || readOnly() || local.value === undefined) {
			group.syncInputs();
			return;
		}
		group.setCheckedValue(local.value, pendingInputEvent ?? event);
		group.syncInputs();
	};

	const context: RadioRootContextValue = { checked, disabled, readOnly, required };

	const element = useRender({
		get render() {
			return local.render ?? "span";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLSpanElement) => setRadioElement(element), local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get id() {
				return local.nativeButton ? inputId() : visualId;
			},
			get role() {
				return local.role ?? "radio";
			},
			get tabIndex() {
				if (local.tabIndex !== undefined) return local.tabIndex;
				if (!group) return disabled() ? -1 : 0;
				return group.highlightedElement() === radioElement() ? 0 : -1;
			},
			get ["aria-checked"]() {
				return local["aria-checked"] ?? checked();
			},
			get ["aria-disabled"]() {
				return local["aria-disabled"] ?? (disabled() || undefined);
			},
			get ["aria-labelledby"]() {
				return local["aria-labelledby"] ?? fallbackAriaLabelledBy();
			},
			get ["data-checked"]() {
				return checked() ? "" : undefined;
			},
			get ["data-unchecked"]() {
				return checked() ? undefined : "";
			},
			get ["data-disabled"]() {
				return disabled() ? "" : undefined;
			},
			get ["data-readonly"]() {
				return readOnly() ? "" : undefined;
			},
			get ["data-required"]() {
				return required() ? "" : undefined;
			},
			get type() {
				return local.nativeButton ? "button" : undefined;
			},
			get disabled() {
				return local.nativeButton ? disabled() : undefined;
			},
			onClick: handleClick,
			onFocus: handleFocus,
			onBlur: handleBlur,
			onKeyDown: handleKeyDown,
			onKeyUp: handleKeyUp,
		} as JSX.HTMLAttributes<HTMLSpanElement>),
	});

	return (
		<RadioRootContext.Provider value={context}>
			{element()}
			<input
				ref={mergeRefs((element: HTMLInputElement) => setInputElement(element), local.inputRef)}
				type="radio"
				form={group?.form()}
				id={local.nativeButton ? undefined : inputId()}
				name={group?.name()}
				tabIndex={-1}
				style={group?.name() ? visuallyHiddenInput : visuallyHidden}
				aria-hidden="true"
				value={local.value === undefined ? undefined : serializeValue(local.value)}
				disabled={disabled()}
				checked={checked()}
				required={required()}
				readOnly={readOnly()}
				onClick={handleInputClick}
				onChange={handleInputChange}
				onFocus={() => radioElement()?.focus()}
			/>
		</RadioRootContext.Provider>
	);
}

export namespace RadioRoot {
	export type Props<Value = unknown> = RadioRootProps<Value>;
}
