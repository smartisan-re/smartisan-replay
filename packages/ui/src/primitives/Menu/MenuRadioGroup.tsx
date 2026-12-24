import { createMemo, createSignal, type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { MenuGroupContext } from "./MenuGroupContext.tsx";
import { MenuRadioGroupContext } from "./MenuSelectionContext.tsx";

export interface MenuRadioGroupProps extends useRender.ComponentProps<"div"> {
	/** The initially selected value. */
	defaultValue?: string;
	/** The currently selected value. */
	value?: string;
	/** Called when an interaction requests that the selected value changes. */
	onValueChange?: (value: string) => void;
	disabled?: boolean;
}

/** Groups menu radio items that share a selected string value. */
export function MenuRadioGroup(props: MenuRadioGroupProps): JSX.Element {
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"role",
		"aria-labelledby",
		"defaultValue",
		"value",
		"onValueChange",
		"disabled",
	]);
	const [uncontrolledValue, setUncontrolledValue] = createSignal(local.defaultValue);
	const [labelId, setLabelId] = createSignal<string>();
	const value = createMemo(() => local.value ?? uncontrolledValue());
	const disabled = createMemo(() => local.disabled ?? false);

	const setValue = (nextValue: string) => {
		if (disabled() || nextValue === value()) return;
		if (local.value === undefined) setUncontrolledValue(nextValue);
		local.onValueChange?.(nextValue);
	};

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return (
				<MenuGroupContext.Provider value={{ labelId, setLabelId }}>
					<MenuRadioGroupContext.Provider value={{ value, disabled, setValue }}>
						{local.children as JSX.Element}
					</MenuRadioGroupContext.Provider>
				</MenuGroupContext.Provider>
			);
		},
		props: mergeProps(others, {
			get role() {
				return local.role ?? "group";
			},
			get ["aria-disabled"]() {
				return disabled() || undefined;
			},
			get ["aria-labelledby"]() {
				return local["aria-labelledby"] ?? labelId();
			},
		}),
	});

	return <>{element()}</>;
}

export namespace MenuRadioGroup {
	export type Props = MenuRadioGroupProps;
}
