import { mergeRefs } from "@solid-primitives/refs";
import {
	createEffect,
	createMemo,
	createSignal,
	type JSX,
	mergeProps,
	onCleanup,
	splitProps,
	type Ref,
} from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import {
	createRadioGroupChangeEventDetails,
	RadioGroupContext,
	type RadioGroupChangeEventDetails,
	type RadioGroupContextValue,
	type RadioGroupItemRegistration,
} from "./RadioGroupContext.tsx";

export interface RadioGroupProps<Value = unknown> extends Omit<
	useRender.ComponentProps<"div">,
	"value"
> {
	/** Whether the component should ignore user interaction. @default false */
	disabled?: boolean;
	/** Whether the user should be unable to select a different radio button. @default false */
	readOnly?: boolean;
	/** Whether the user must choose a value before submitting a form. @default false */
	required?: boolean;
	/** Identifies the field when a form is submitted. */
	name?: string;
	/** Identifies the form that owns the radio inputs. */
	form?: string;
	/** The controlled selected value. */
	value?: Value;
	/** The initially selected value when uncontrolled. */
	defaultValue?: Value;
	/** Called when an interaction requests that the selected value changes. */
	onValueChange?: (value: Value, eventDetails: RadioGroup.ChangeEventDetails) => void;
	/** Receives the checked radio input, or the first enabled input when none is checked. */
	inputRef?: Ref<HTMLInputElement | null>;
}

function sortItems(items: RadioGroupItemRegistration[]): RadioGroupItemRegistration[] {
	return [...items]
		.filter((item) => item.element.isConnected && item.input.isConnected)
		.sort((a, b) => (a.element.compareDocumentPosition(b.element) & 4 ? -1 : 1));
}

function getDirection(element: HTMLElement): "ltr" | "rtl" {
	const explicitDirection = element.closest<HTMLElement>("[dir]")?.dir;
	if (explicitDirection === "rtl") return "rtl";
	return element.ownerDocument.defaultView?.getComputedStyle(element).direction === "rtl"
		? "rtl"
		: "ltr";
}

/** Provides shared state and composite keyboard navigation to a series of radio buttons. */
export function RadioGroup<Value = unknown>(props: RadioGroupProps<Value>): JSX.Element {
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"role",
		"aria-required",
		"aria-disabled",
		"aria-readonly",
		"disabled",
		"readOnly",
		"required",
		"name",
		"form",
		"value",
		"defaultValue",
		"onValueChange",
		"inputRef",
		"onKeyDown",
		"data-disabled",
		"data-readonly",
		"data-required",
	]);
	const [uncontrolledValue, setUncontrolledValue] = createSignal<Value | undefined>(
		local.defaultValue,
	);
	const [items, setItems] = createSignal<RadioGroupItemRegistration[]>([]);
	const [rootElement, setRootElement] = createSignal<HTMLElement>();
	const [highlightedElement, setHighlightedElement] = createSignal<HTMLElement>();
	const [touched, setTouched] = createSignal(false);
	const checkedValue = createMemo<unknown>(() =>
		local.value === undefined ? uncontrolledValue() : local.value,
	);
	const disabled = createMemo(() => local.disabled ?? false);
	const readOnly = createMemo(() => local.readOnly ?? false);
	const required = createMemo(() => local.required ?? false);
	const orderedItems = createMemo(() => sortItems(items()));
	let currentInput: HTMLInputElement | null = null;
	let currentInputRef = local.inputRef;

	const assignInputRef = (nextInput: HTMLInputElement | null) => {
		if (currentInput === nextInput) return;
		currentInput = nextInput;
		if (typeof currentInputRef === "function") currentInputRef(nextInput);
	};

	const refreshInput = (item: RadioGroupItemRegistration) => {
		if (item.disabled()) {
			if (currentInput === item.input) assignInputRef(null);
			return;
		}
		if (item.checked() || currentInput === null || currentInput.disabled) {
			assignInputRef(item.input);
		}
	};

	const registerItem = (item: RadioGroupItemRegistration) => {
		setItems((current) => [...current, item]);
		refreshInput(item);
		return () => {
			setItems((current) => current.filter((candidate) => candidate !== item));
			if (currentInput === item.input) assignInputRef(null);
		};
	};

	const syncInputs = () => {
		for (const item of items()) item.input.checked = item.checked();
	};

	const setCheckedValue: RadioGroupContextValue["setCheckedValue"] = (nextValue, event) => {
		if (disabled() || readOnly() || nextValue === checkedValue()) return;
		const eventDetails = createRadioGroupChangeEventDetails(event);
		local.onValueChange?.(nextValue as Value, eventDetails);
		if (eventDetails.isCanceled) return;
		if (local.value === undefined) setUncontrolledValue(() => nextValue as Value);
	};

	createEffect(() => {
		const nextInputRef = local.inputRef;
		if (nextInputRef === currentInputRef) return;
		if (typeof currentInputRef === "function" && currentInput) currentInputRef(null);
		currentInputRef = nextInputRef;
		if (typeof currentInputRef === "function" && currentInput) currentInputRef(currentInput);
	});

	createEffect(() => {
		checkedValue();
		syncInputs();
	});

	createEffect(() => {
		const currentItems = orderedItems();
		const current = highlightedElement();
		const currentItem = currentItems.find((item) => item.element === current);
		if (currentItem) return;
		const checkedItem = currentItems.find((item) => item.checked());
		const fallbackItem =
			checkedItem ?? currentItems.find((item) => !item.disabled()) ?? currentItems[0];
		setHighlightedElement(fallbackItem?.element);
	});

	onCleanup(() => {
		if (typeof currentInputRef === "function" && currentInput) currentInputRef(null);
	});

	const handleKeyDownCapture = (event: KeyboardEvent) => {
		if (event.key.startsWith("Arrow")) setTouched(true);
	};

	const handleKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (event) => {
		if (callHandler(event, local.onKeyDown)) return;
		if (!["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(event.key)) return;
		if (event.ctrlKey || event.altKey || event.metaKey) return;

		const root = rootElement();
		if (!root) return;
		const currentItems = orderedItems();
		if (currentItems.length === 0) return;
		const currentIndex = currentItems.findIndex((item) => item.element === event.target);
		if (currentIndex === -1) return;
		const rtl = getDirection(root) === "rtl";
		const forward = event.key === "ArrowDown" || event.key === (rtl ? "ArrowLeft" : "ArrowRight");
		let nextItem: RadioGroupItemRegistration | undefined;
		for (let offset = 1; offset <= currentItems.length; offset += 1) {
			const nextIndex =
				(currentIndex + (forward ? offset : -offset) + currentItems.length) % currentItems.length;
			const candidate = currentItems[nextIndex];
			if (candidate && !candidate.disabled()) {
				nextItem = candidate;
				break;
			}
		}
		if (!nextItem || nextItem.element === highlightedElement()) return;

		event.preventDefault();
		event.stopPropagation();
		setHighlightedElement(nextItem.element);
		queueMicrotask(() => nextItem.element.isConnected && nextItem.element.focus());
	};

	const context: RadioGroupContextValue = {
		checkedValue,
		disabled,
		readOnly,
		required,
		form: () => local.form,
		name: () => local.name,
		touched,
		setTouched,
		setCheckedValue,
		items,
		registerItem,
		refreshInput,
		highlightedElement,
		setHighlightedElement,
		syncInputs,
	};

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			setRootElement(element);
			element.addEventListener("keydown", handleKeyDownCapture, true);
			onCleanup(() => element.removeEventListener("keydown", handleKeyDownCapture, true));
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get role() {
				return local.role ?? "radiogroup";
			},
			get ["aria-required"]() {
				return local["aria-required"] ?? (required() || undefined);
			},
			get ["aria-disabled"]() {
				return local["aria-disabled"] ?? (disabled() || undefined);
			},
			get ["aria-readonly"]() {
				return local["aria-readonly"] ?? (readOnly() || undefined);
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
			onKeyDown: handleKeyDown,
		}),
	});

	return <RadioGroupContext.Provider value={context}>{element()}</RadioGroupContext.Provider>;
}

export namespace RadioGroup {
	export type Props<Value = unknown> = RadioGroupProps<Value>;
	export type ChangeEventDetails = RadioGroupChangeEventDetails;
	export type ChangeEventReason = "none";
}
