import { createMemo, createSignal, type JSX, Show, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { MenuItem, type MenuItemProps } from "./MenuItem.tsx";
import { MenuSelectionItemContext, useMenuSelectionItemContext } from "./MenuSelectionContext.tsx";

export interface MenuCheckboxItemProps extends Omit<MenuItemProps, "role" | "aria-checked"> {
	/** Whether the item is initially checked. @default false */
	defaultChecked?: boolean;
	/** Whether the item is currently checked. */
	checked?: boolean;
	/** Called when an interaction requests that the checked state changes. */
	onCheckedChange?: (checked: boolean) => void;
}

/** A menu item that toggles a boolean setting. */
export function MenuCheckboxItem(props: MenuCheckboxItemProps): JSX.Element {
	const [local, itemProps] = splitProps(props, [
		"children",
		"defaultChecked",
		"checked",
		"onCheckedChange",
		"disabled",
		"closeOnClick",
		"onClick",
	]);
	const [uncontrolledChecked, setUncontrolledChecked] = createSignal(local.defaultChecked ?? false);
	const checked = createMemo(() => local.checked ?? uncontrolledChecked());
	const disabled = createMemo(() => local.disabled ?? false);

	const handleClick: JSX.EventHandler<HTMLDivElement, MouseEvent> = (event) => {
		if (callHandler(event, local.onClick)) return;
		const nextChecked = !checked();
		if (local.checked === undefined) setUncontrolledChecked(nextChecked);
		local.onCheckedChange?.(nextChecked);
	};

	return (
		<MenuSelectionItemContext.Provider value={{ checked, disabled }}>
			<MenuItem
				{...itemProps}
				disabled={disabled()}
				closeOnClick={local.closeOnClick ?? false}
				role="menuitemcheckbox"
				aria-checked={checked()}
				onClick={handleClick}
			>
				{local.children}
			</MenuItem>
		</MenuSelectionItemContext.Provider>
	);
}

export interface MenuCheckboxItemIndicatorProps extends useRender.ComponentProps<"span"> {
	/** Whether to keep the indicator mounted while the item is unchecked. @default false */
	keepMounted?: boolean;
}

/** An indicator rendered while its checkbox item is checked. */
export function MenuCheckboxItemIndicator(props: MenuCheckboxItemIndicatorProps): JSX.Element {
	const context = useMenuSelectionItemContext("<Menu.CheckboxItemIndicator>");
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"keepMounted",
		"hidden",
	]);
	const element = useRender({
		get render() {
			return local.render ?? "span";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: {
			...others,
			"aria-hidden": "true",
			get hidden() {
				return local.hidden ?? !context.checked();
			},
		},
	});

	return <Show when={context.checked() || local.keepMounted}>{element()}</Show>;
}

export namespace MenuCheckboxItem {
	export type Props = MenuCheckboxItemProps;
}

export namespace MenuCheckboxItemIndicator {
	export type Props = MenuCheckboxItemIndicatorProps;
}
